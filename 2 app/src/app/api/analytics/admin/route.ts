import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  users, referralClicks, videoDownloads, earnings, offers,
  videos, offerClicks,
} from "@/db/schema";
import { desc, sql, gte } from "drizzle-orm";

/* ============================================================
   GET /api/analytics/admin?range=7
   Admin-level analytics for the entire platform.
   range: 1 | 7 | 30 | 0 (all time)
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const range = parseInt(req.nextUrl.searchParams.get("range") || "7");
    const since = range > 0 ? new Date(Date.now() - range * 86400000) : new Date(0);

    const whereDate = (col: ReturnType<typeof sql>) =>
      range > 0 ? gte(col as never, since) : undefined;

    // ── Totals ──
    const totalUsers = await db.select({ c: sql<number>`count(*)::int` }).from(users);

    const totalClicks = await db.select({ c: sql<number>`count(*)::int` }).from(referralClicks)
      .where(whereDate(sql`${referralClicks.createdAt}`));
    const totalDownloads = await db.select({ c: sql<number>`count(*)::int` }).from(videoDownloads)
      .where(whereDate(sql`${videoDownloads.createdAt}`));
    const totalEarnings = await db.select({ t: sql<string>`coalesce(sum(${earnings.amount}), 0)` }).from(earnings)
      .where(whereDate(sql`${earnings.createdAt}`));
    const totalOffers = await db.select({ c: sql<number>`count(*)::int` }).from(offers);

    // ── Daily charts ──
    const daysToChart = range > 0 ? range : 30;
    const chartSince = new Date(Date.now() - daysToChart * 86400000);

    const dailyClicks = await db
      .select({ date: sql<string>`to_char(${referralClicks.createdAt}::date,'YYYY-MM-DD')`, count: sql<number>`count(*)::int` })
      .from(referralClicks).where(gte(referralClicks.createdAt, chartSince))
      .groupBy(sql`${referralClicks.createdAt}::date`).orderBy(sql`${referralClicks.createdAt}::date`);

    const dailyDownloads = await db
      .select({ date: sql<string>`to_char(${videoDownloads.createdAt}::date,'YYYY-MM-DD')`, count: sql<number>`count(*)::int` })
      .from(videoDownloads).where(gte(videoDownloads.createdAt, chartSince))
      .groupBy(sql`${videoDownloads.createdAt}::date`).orderBy(sql`${videoDownloads.createdAt}::date`);

    const dailyEarnings = await db
      .select({ date: sql<string>`to_char(${earnings.createdAt}::date,'YYYY-MM-DD')`, total: sql<string>`coalesce(sum(${earnings.amount}),0)` })
      .from(earnings).where(gte(earnings.createdAt, chartSince))
      .groupBy(sql`${earnings.createdAt}::date`).orderBy(sql`${earnings.createdAt}::date`);

    const dailySignups = await db
      .select({ date: sql<string>`to_char(${users.createdAt}::date,'YYYY-MM-DD')`, count: sql<number>`count(*)::int` })
      .from(users).where(gte(users.createdAt, chartSince))
      .groupBy(sql`${users.createdAt}::date`).orderBy(sql`${users.createdAt}::date`);

    // ── Most active users (by total clicks) ──
    const mostActiveUsers = await db
      .select({
        userId: referralClicks.userId,
        userName: users.name,
        userEmail: users.email,
        clicks: sql<number>`count(*)::int`,
      })
      .from(referralClicks)
      .innerJoin(users, sql`${referralClicks.userId} = ${users.id}`)
      .where(whereDate(sql`${referralClicks.createdAt}`))
      .groupBy(referralClicks.userId, users.name, users.email)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    // ── Most downloaded videos ──
    const mostDownloadedVideos = await db
      .select({
        videoId: videoDownloads.videoId,
        videoTitle: videos.title,
        count: sql<number>`count(*)::int`,
      })
      .from(videoDownloads)
      .innerJoin(videos, sql`${videoDownloads.videoId} = ${videos.id}`)
      .where(whereDate(sql`${videoDownloads.createdAt}`))
      .groupBy(videoDownloads.videoId, videos.title)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    // ── Most clicked offers ──
    const mostClickedOffers = await db
      .select({
        offerId: offerClicks.offerId,
        offerTitle: offers.title,
        clicks: sql<number>`count(*)::int`,
        reward: offers.rewardAmount,
      })
      .from(offerClicks)
      .innerJoin(offers, sql`${offerClicks.offerId} = ${offers.id}`)
      .where(whereDate(sql`${offerClicks.createdAt}`))
      .groupBy(offerClicks.offerId, offers.title, offers.rewardAmount)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    // ── Fill missing dates ──
    const fillDates = (data: { date: string; count?: number; total?: string }[], key: "count" | "total") => {
      const map = new Map(data.map(d => [d.date, key === "count" ? (d.count ?? 0) : parseFloat(d.total ?? "0")]));
      const result: { date: string; value: number }[] = [];
      for (let i = daysToChart - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const dateStr = d.toISOString().split("T")[0];
        result.push({ date: dateStr, value: map.get(dateStr) ?? 0 });
      }
      return result;
    };

    return NextResponse.json({
      range,
      totals: {
        users: totalUsers[0]?.c ?? 0,
        clicks: totalClicks[0]?.c ?? 0,
        downloads: totalDownloads[0]?.c ?? 0,
        earnings: parseFloat(totalEarnings[0]?.t ?? "0"),
        offers: totalOffers[0]?.c ?? 0,
      },
      charts: {
        clicks: fillDates(dailyClicks, "count"),
        downloads: fillDates(dailyDownloads, "count"),
        earnings: fillDates(dailyEarnings, "total"),
        signups: fillDates(dailySignups, "count"),
      },
      leaderboards: {
        mostActiveUsers,
        mostDownloadedVideos,
        mostClickedOffers: mostClickedOffers.map(o => ({ ...o, reward: parseFloat(o.reward) })),
      },
    });
  } catch (error) {
    console.error("Admin analytics error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
