import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { 
  videoDownloads, 
  referralClicks,
  offerClicks, 
  referrals, 
  wallets, 
  users, 
  videos,
  transactions,
  offers,
  earnings,
} from "@/db/schema";
import { eq, desc, sql, and } from "drizzle-orm";

/* ============================================================
   GET /api/dashboard?userId=X
   Comprehensive dashboard stats with full click analytics.
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const uid = parseInt(userId);

    // ── User info ──
    const userResult = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        referralCode: users.referralCode,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, uid))
      .limit(1);

    if (userResult.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const user = userResult[0];

    // ── Wallet ──
    const walletResult = await db.select().from(wallets).where(eq(wallets.userId, uid)).limit(1);
    const wallet = walletResult[0] || {
      availableBalance: "0.00", pendingBalance: "0.00",
      totalEarned: "0.00", totalWithdrawn: "0.00",
    };

    // ── Downloads ──
    const downloadsResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(eq(videoDownloads.userId, uid));

    const downloadsTodayResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(and(
        eq(videoDownloads.userId, uid),
        sql`${videoDownloads.createdAt} >= CURRENT_DATE`
      ));

    const downloadsWeekResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videoDownloads)
      .where(and(
        eq(videoDownloads.userId, uid),
        sql`${videoDownloads.createdAt} >= CURRENT_DATE - interval '7 days'`
      ));

    // ── Referral clicks (unified log) ──
    const clicksResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(eq(referralClicks.userId, uid));

    // ── Offer clicks only ──
    const offerClicksResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(offerClicks)
      .where(eq(offerClicks.userId, uid));

    // ── Clicks today ──
    const clicksTodayResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(and(
        eq(referralClicks.userId, uid),
        sql`${referralClicks.createdAt} >= CURRENT_DATE`
      ));

    // ── Clicks this week ──
    const clicksWeekResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(and(
        eq(referralClicks.userId, uid),
        sql`${referralClicks.createdAt} >= CURRENT_DATE - interval '7 days'`
      ));

    // ── Converted clicks ──
    const convertedResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks)
      .where(and(eq(referralClicks.userId, uid), eq(referralClicks.converted, true)));

    // ── Referrals ──
    const referralsResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referrals)
      .where(eq(referrals.referrerUserId, uid));

    // ── Earnings ──
    const earningsTotalResult = await db
      .select({ total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(eq(earnings.userId, uid));

    const earningsPendingResult = await db
      .select({ total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(and(eq(earnings.userId, uid), eq(earnings.status, "pending")));

    const earningsCompletedResult = await db
      .select({ total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(and(eq(earnings.userId, uid), eq(earnings.status, "completed")));

    // ── Recent activity (last 15 events: downloads + clicks + referrals + transactions) ──
    const recentDownloads = await db
      .select({
        type: sql<string>`'download'`,
        title: videos.title,
        createdAt: videoDownloads.createdAt,
      })
      .from(videoDownloads)
      .innerJoin(videos, eq(videoDownloads.videoId, videos.id))
      .where(eq(videoDownloads.userId, uid))
      .orderBy(desc(videoDownloads.createdAt))
      .limit(5);

    const recentClicks = await db
      .select({
        type: sql<string>`'click'`,
        title: sql<string>`COALESCE(${offers.title}, 'Referral link')`,
        createdAt: referralClicks.createdAt,
      })
      .from(referralClicks)
      .leftJoin(offers, eq(referralClicks.offerId, offers.id))
      .where(eq(referralClicks.userId, uid))
      .orderBy(desc(referralClicks.createdAt))
      .limit(5);

    const recentReferrals = await db
      .select({
        type: sql<string>`'referral'`,
        title: users.name,
        createdAt: referrals.createdAt,
      })
      .from(referrals)
      .innerJoin(users, eq(referrals.referredUserId, users.id))
      .where(eq(referrals.referrerUserId, uid))
      .orderBy(desc(referrals.createdAt))
      .limit(5);

    const recentTransactions = await db
      .select({
        type: transactions.type,
        amount: transactions.amount,
        description: transactions.description,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .where(eq(transactions.userId, uid))
      .orderBy(desc(transactions.createdAt))
      .limit(5);

    // Combine and sort
    const recentActivity = [
      ...recentDownloads.map(d => ({
        type: "download" as const,
        title: `Downloaded: ${d.title}`,
        createdAt: d.createdAt,
      })),
      ...recentClicks.map(c => ({
        type: "click" as const,
        title: `Click: ${c.title}`,
        createdAt: c.createdAt,
      })),
      ...recentReferrals.map(r => ({
        type: "referral" as const,
        title: `${r.title} joined via your link`,
        createdAt: r.createdAt,
      })),
      ...recentTransactions.map(t => ({
        type: "transaction" as const,
        title: t.description || `${t.type}: $${t.amount}`,
        createdAt: t.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 15);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        referralCode: user.referralCode,
        memberSince: user.createdAt,
      },
      stats: {
        totalDownloads: downloadsResult[0]?.count ?? 0,
        downloadsToday: downloadsTodayResult[0]?.count ?? 0,
        downloadsThisWeek: downloadsWeekResult[0]?.count ?? 0,
        totalClicks: clicksResult[0]?.count ?? 0,
        offerClicks: offerClicksResult[0]?.count ?? 0,
        clicksToday: clicksTodayResult[0]?.count ?? 0,
        clicksThisWeek: clicksWeekResult[0]?.count ?? 0,
        convertedClicks: convertedResult[0]?.count ?? 0,
        totalReferrals: referralsResult[0]?.count ?? 0,
        availableBalance: parseFloat(wallet.availableBalance),
        pendingBalance: parseFloat(wallet.pendingBalance),
        totalEarned: parseFloat(wallet.totalEarned),
        totalWithdrawn: parseFloat(wallet.totalWithdrawn),
        earningsTotal: parseFloat(earningsTotalResult[0]?.total ?? "0"),
        earningsPending: parseFloat(earningsPendingResult[0]?.total ?? "0"),
        earningsCompleted: parseFloat(earningsCompletedResult[0]?.total ?? "0"),
      },
      recentActivity,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
