import { NextResponse } from "next/server";
import { db } from "@/db";
import { videoDownloads, videos, users, offers } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";

/* ============================================================
   GET /api/admin/downloads
   Full download analytics for admin:
   - Total downloads
   - Downloads per user (top 20)
   - Downloads per video (top 20)
   - Downloads per offer (top 20)
   - Recent download log
   ============================================================ */
export async function GET() {
  try {
    // ── Total downloads ──
    const totalResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads);

    // ── Downloads today ──
    const todayResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(sql`${videoDownloads.createdAt} >= CURRENT_DATE`);

    // ── Downloads this week ──
    const weekResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(sql`${videoDownloads.createdAt} >= CURRENT_DATE - interval '7 days'`);

    // ── Per-user breakdown (top 20) ──
    const perUser = await db
      .select({
        userId: videoDownloads.userId,
        userName: users.name,
        userEmail: users.email,
        count: sql<number>`count(*)::int`,
      })
      .from(videoDownloads)
      .innerJoin(users, eq(videoDownloads.userId, users.id))
      .groupBy(videoDownloads.userId, users.name, users.email)
      .orderBy(sql`count(*) DESC`)
      .limit(20);

    // ── Per-video breakdown (top 20) ──
    const perVideo = await db
      .select({
        videoId: videoDownloads.videoId,
        videoTitle: videos.title,
        count: sql<number>`count(*)::int`,
      })
      .from(videoDownloads)
      .innerJoin(videos, eq(videoDownloads.videoId, videos.id))
      .groupBy(videoDownloads.videoId, videos.title)
      .orderBy(sql`count(*) DESC`)
      .limit(20);

    // ── Per-offer breakdown (top 20) ──
    const perOffer = await db
      .select({
        offerId: offers.id,
        offerTitle: offers.title,
        count: sql<number>`count(*)::int`,
      })
      .from(videoDownloads)
      .innerJoin(offers, eq(videoDownloads.offerId, offers.id))
      .groupBy(offers.id, offers.title)
      .orderBy(sql`count(*) DESC`)
      .limit(20);

    // ── Recent download log (last 50) ──
    const recentDownloads = await db
      .select({
        id: videoDownloads.id,
        userName: users.name,
        userEmail: users.email,
        videoTitle: videos.title,
        offerTitle: offers.title,
        createdAt: videoDownloads.createdAt,
      })
      .from(videoDownloads)
      .innerJoin(users, eq(videoDownloads.userId, users.id))
      .innerJoin(videos, eq(videoDownloads.videoId, videos.id))
      .leftJoin(offers, eq(videoDownloads.offerId, offers.id))
      .orderBy(desc(videoDownloads.createdAt))
      .limit(50);

    return NextResponse.json({
      totalDownloads: totalResult[0]?.count ?? 0,
      downloadsToday: todayResult[0]?.count ?? 0,
      downloadsThisWeek: weekResult[0]?.count ?? 0,
      perUser,
      perVideo,
      perOffer,
      recentDownloads,
    });
  } catch (error) {
    console.error("Admin downloads error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
