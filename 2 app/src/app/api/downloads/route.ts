import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { videoDownloads, videos, offers, earnings, users } from "@/db/schema";
import { eq, desc, sql, and, gte } from "drizzle-orm";

/* ============================================================
   POST /api/downloads
   Record a video download.
   - Prevents duplicate records within a 60-second window.
   - Links the download to an offer if video is associated.
   - Creates a pending earning for the download.
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, videoId } = body;

    if (!userId || !videoId) {
      return NextResponse.json({ error: "userId and videoId required" }, { status: 400 });
    }

    const uid = parseInt(userId);
    const vid = parseInt(videoId);

    // ── Duplicate prevention: same user + same video within 60 seconds ──
    const cutoff = new Date(Date.now() - 60_000);
    const recentDup = await db
      .select({ id: videoDownloads.id })
      .from(videoDownloads)
      .where(
        and(
          eq(videoDownloads.userId, uid),
          eq(videoDownloads.videoId, vid),
          gte(videoDownloads.createdAt, cutoff)
        )
      )
      .limit(1);

    if (recentDup.length > 0) {
      return NextResponse.json({ success: true, duplicate: true, message: "Download already recorded" });
    }

    // ── Find associated offer (if any) ──
    const offerResult = await db
      .select({ id: offers.id, rewardAmount: offers.rewardAmount, title: offers.title })
      .from(offers)
      .where(and(eq(offers.videoId, vid), eq(offers.isActive, true)))
      .limit(1);

    const linkedOffer = offerResult.length > 0 ? offerResult[0] : null;

    // ── Client info ──
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = req.headers.get("user-agent") || "";

    // ── Record the download ──
    const [download] = await db.insert(videoDownloads).values({
      userId: uid,
      videoId: vid,
      offerId: linkedOffer?.id ?? null,
      ipAddress,
      userAgent,
    }).returning();

    // ── Increment video download_count ──
    await db
      .update(videos)
      .set({ downloadCount: sql`${videos.downloadCount} + 1` })
      .where(eq(videos.id, vid));

    // ── Create a pending earning if the linked offer has a reward ──
    let earningCreated = false;
    if (linkedOffer) {
      const reward = parseFloat(linkedOffer.rewardAmount);
      if (reward > 0) {
        // Get video title for description
        const videoResult = await db
          .select({ title: videos.title })
          .from(videos)
          .where(eq(videos.id, vid))
          .limit(1);

        const videoTitle = videoResult[0]?.title ?? "Video";

        await db.insert(earnings).values({
          userId: uid,
          type: "video_download",
          amount: reward.toFixed(2),
          status: "pending",
          description: `Download: ${videoTitle} (${linkedOffer.title})`,
          referenceId: linkedOffer.id,
        });
        earningCreated = true;
      }
    }

    return NextResponse.json({
      success: true,
      downloadId: download.id,
      offerId: linkedOffer?.id ?? null,
      earningCreated,
    });
  } catch (error) {
    console.error("Download tracking error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   GET /api/downloads?userId=X
   Get download history + stats for a user, with offer linkage.
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const uid = parseInt(userId);

    // ── Download history with video + offer info ──
    const downloadHistory = await db
      .select({
        id: videoDownloads.id,
        videoId: videoDownloads.videoId,
        offerId: videoDownloads.offerId,
        videoTitle: videos.title,
        videoUrl: videos.videoUrl,
        offerTitle: offers.title,
        createdAt: videoDownloads.createdAt,
      })
      .from(videoDownloads)
      .innerJoin(videos, eq(videoDownloads.videoId, videos.id))
      .leftJoin(offers, eq(videoDownloads.offerId, offers.id))
      .where(eq(videoDownloads.userId, uid))
      .orderBy(desc(videoDownloads.createdAt))
      .limit(100);

    // ── Total downloads ──
    const totalResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(eq(videoDownloads.userId, uid));

    // ── Downloads today ──
    const todayResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(
        and(
          eq(videoDownloads.userId, uid),
          sql`${videoDownloads.createdAt} >= CURRENT_DATE`
        )
      );

    // ── Downloads this week ──
    const weekResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(
        and(
          eq(videoDownloads.userId, uid),
          sql`${videoDownloads.createdAt} >= CURRENT_DATE - interval '7 days'`
        )
      );

    // ── Per-video breakdown ──
    const perVideo = await db
      .select({
        videoId: videoDownloads.videoId,
        videoTitle: videos.title,
        count: sql<number>`count(*)::int`,
      })
      .from(videoDownloads)
      .innerJoin(videos, eq(videoDownloads.videoId, videos.id))
      .where(eq(videoDownloads.userId, uid))
      .groupBy(videoDownloads.videoId, videos.title)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    return NextResponse.json({
      downloads: downloadHistory,
      totalDownloads: totalResult[0]?.count ?? 0,
      downloadsToday: todayResult[0]?.count ?? 0,
      downloadsThisWeek: weekResult[0]?.count ?? 0,
      perVideo,
    });
  } catch (error) {
    console.error("Get downloads error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
