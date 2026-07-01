import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { referralClicks, offerClicks, offers, users, earnings } from "@/db/schema";
import { eq, desc, sql, and } from "drizzle-orm";

/* ============================================================
   POST /api/clicks
   Universal click tracker.
   Accepts: { referralCode, offerId?, videoId?, referer? }
   Resolves referralCode → userId, then writes to the correct
   table (offer_clicks or referral_clicks).
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { referralCode, offerId, videoId, referer } = body;

    if (!referralCode) {
      return NextResponse.json({ error: "referralCode required" }, { status: 400 });
    }

    // Resolve referral code → user
    const userResult = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.referralCode, referralCode))
      .limit(1);

    if (userResult.length === 0) {
      return NextResponse.json({ error: "Invalid referral code" }, { status: 404 });
    }

    const userId = userResult[0].id;

    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = req.headers.get("user-agent") || "";

    // If offerId is provided, write to offer_clicks AND increment offer.click_count
    if (offerId) {
      const oid = parseInt(offerId);

      await db.insert(offerClicks).values({
        userId,
        referralCode,
        offerId: oid,
        ipAddress,
        userAgent,
      });

      await db
        .update(offers)
        .set({ clickCount: sql`${offers.clickCount} + 1` })
        .where(eq(offers.id, oid));

      // Create a pending earning for this offer click
      const offerResult = await db.select().from(offers).where(eq(offers.id, oid)).limit(1);
      if (offerResult.length > 0) {
        const offer = offerResult[0];
        const reward = parseFloat(offer.rewardAmount);
        if (reward > 0) {
          await db.insert(earnings).values({
            userId,
            type: "offer_click",
            amount: reward.toFixed(2),
            status: "pending",
            description: `Click on "${offer.title}"`,
            referenceId: oid,
          });
        }
      }
    }

    // Always write to referral_clicks (the unified log)
    const [click] = await db.insert(referralClicks).values({
      userId,
      referralCode,
      offerId: offerId ? parseInt(offerId) : null,
      videoId: videoId ? parseInt(videoId) : null,
      ipAddress,
      userAgent,
      referer: referer || null,
    }).returning();

    return NextResponse.json({ success: true, clickId: click.id });
  } catch (error) {
    console.error("Click tracking error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   GET /api/clicks?userId=X
   Get click statistics and recent history for a user.
   Merges referral_clicks + offer_clicks into a single timeline.
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const uid = parseInt(userId);

    // Recent referral clicks with offer title when available
    const recentClicks = await db
      .select({
        id: referralClicks.id,
        referralCode: referralClicks.referralCode,
        offerId: referralClicks.offerId,
        videoId: referralClicks.videoId,
        converted: referralClicks.converted,
        createdAt: referralClicks.createdAt,
        offerTitle: offers.title,
      })
      .from(referralClicks)
      .leftJoin(offers, eq(referralClicks.offerId, offers.id))
      .where(eq(referralClicks.userId, uid))
      .orderBy(desc(referralClicks.createdAt))
      .limit(50);

    // Total referral-link clicks
    const totalResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(eq(referralClicks.userId, uid));

    // Total offer-specific clicks
    const offerClicksResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(offerClicks)
      .where(eq(offerClicks.userId, uid));

    // Converted clicks (someone signed up)
    const convertedResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(and(eq(referralClicks.userId, uid), eq(referralClicks.converted, true)));

    // Clicks today
    const todayResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(
        and(
          eq(referralClicks.userId, uid),
          sql`${referralClicks.createdAt} >= CURRENT_DATE`
        )
      );

    // Clicks this week
    const weekResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(
        and(
          eq(referralClicks.userId, uid),
          sql`${referralClicks.createdAt} >= CURRENT_DATE - interval '7 days'`
        )
      );

    return NextResponse.json({
      recentClicks,
      totalClicks: totalResult[0]?.count ?? 0,
      offerClicks: offerClicksResult[0]?.count ?? 0,
      convertedClicks: convertedResult[0]?.count ?? 0,
      clicksToday: todayResult[0]?.count ?? 0,
      clicksThisWeek: weekResult[0]?.count ?? 0,
    });
  } catch (error) {
    console.error("Get clicks error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
