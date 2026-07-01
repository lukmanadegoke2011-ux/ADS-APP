import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  referralClicks, videoDownloads, earnings, offers,
  offerClicks, referrals, wallets,
} from "@/db/schema";
import { eq, desc, sql, and, gte } from "drizzle-orm";

/* ============================================================
   GET /api/analytics/user?userId=X&range=7
   User-facing analytics with daily chart data.
   range: 7 | 30 | 90 | 365  (days, default 7)
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    const range = parseInt(req.nextUrl.searchParams.get("range") || "7");
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    const uid = parseInt(userId);
    const since = new Date(Date.now() - range * 86400000);

    // ── Daily clicks ──
    const dailyClicks = await db
      .select({
        date: sql<string>`to_char(${referralClicks.createdAt}::date, 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(referralClicks)
      .where(and(eq(referralClicks.userId, uid), gte(referralClicks.createdAt, since)))
      .groupBy(sql`${referralClicks.createdAt}::date`)
      .orderBy(sql`${referralClicks.createdAt}::date`);

    // ── Daily downloads ──
    const dailyDownloads = await db
      .select({
        date: sql<string>`to_char(${videoDownloads.createdAt}::date, 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(videoDownloads)
      .where(and(eq(videoDownloads.userId, uid), gte(videoDownloads.createdAt, since)))
      .groupBy(sql`${videoDownloads.createdAt}::date`)
      .orderBy(sql`${videoDownloads.createdAt}::date`);

    // ── Daily earnings ──
    const dailyEarnings = await db
      .select({
        date: sql<string>`to_char(${earnings.createdAt}::date, 'YYYY-MM-DD')`,
        total: sql<string>`coalesce(sum(${earnings.amount}), 0)`,
      })
      .from(earnings)
      .where(and(eq(earnings.userId, uid), gte(earnings.createdAt, since)))
      .groupBy(sql`${earnings.createdAt}::date`)
      .orderBy(sql`${earnings.createdAt}::date`);

    // ── Totals in range ──
    const clicksTotal = await db.select({ c: sql<number>`count(*)::int` }).from(referralClicks)
      .where(and(eq(referralClicks.userId, uid), gte(referralClicks.createdAt, since)));
    const downloadsTotal = await db.select({ c: sql<number>`count(*)::int` }).from(videoDownloads)
      .where(and(eq(videoDownloads.userId, uid), gte(videoDownloads.createdAt, since)));
    const earningsTotal = await db.select({ t: sql<string>`coalesce(sum(${earnings.amount}), 0)` }).from(earnings)
      .where(and(eq(earnings.userId, uid), gte(earnings.createdAt, since)));

    // ── Active offers count ──
    const activeOffers = await db.select({ c: sql<number>`count(*)::int` }).from(offers).where(eq(offers.isActive, true));

    // ── Referral performance ──
    const totalReferrals = await db.select({ c: sql<number>`count(*)::int` }).from(referrals).where(eq(referrals.referrerUserId, uid));
    const walletResult = await db.select().from(wallets).where(eq(wallets.userId, uid)).limit(1);

    // ── Top offers for this user (by their clicks) ──
    const topOffers = await db
      .select({
        offerId: offerClicks.offerId,
        offerTitle: offers.title,
        clicks: sql<number>`count(*)::int`,
        reward: offers.rewardAmount,
      })
      .from(offerClicks)
      .innerJoin(offers, eq(offerClicks.offerId, offers.id))
      .where(and(eq(offerClicks.userId, uid), gte(offerClicks.createdAt, since)))
      .groupBy(offerClicks.offerId, offers.title, offers.rewardAmount)
      .orderBy(sql`count(*) DESC`)
      .limit(5);

    // ── Fill in missing dates for charts ──
    const fillDates = (data: { date: string; count?: number; total?: string }[], key: "count" | "total") => {
      const map = new Map(data.map(d => [d.date, key === "count" ? (d.count ?? 0) : parseFloat(d.total ?? "0")]));
      const result: { date: string; value: number }[] = [];
      for (let i = range - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const dateStr = d.toISOString().split("T")[0];
        result.push({ date: dateStr, value: map.get(dateStr) ?? 0 });
      }
      return result;
    };

    return NextResponse.json({
      range,
      totals: {
        clicks: clicksTotal[0]?.c ?? 0,
        downloads: downloadsTotal[0]?.c ?? 0,
        earnings: parseFloat(earningsTotal[0]?.t ?? "0"),
        activeOffers: activeOffers[0]?.c ?? 0,
        referrals: totalReferrals[0]?.c ?? 0,
        walletBalance: walletResult[0] ? parseFloat(walletResult[0].availableBalance) : 0,
      },
      charts: {
        clicks: fillDates(dailyClicks, "count"),
        downloads: fillDates(dailyDownloads, "count"),
        earnings: fillDates(dailyEarnings, "total"),
      },
      topOffers: topOffers.map(o => ({ ...o, reward: parseFloat(o.reward) })),
    });
  } catch (error) {
    console.error("User analytics error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
