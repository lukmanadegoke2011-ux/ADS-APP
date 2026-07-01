import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, referralClicks, videoDownloads, earnings } from "@/db/schema";
import { sql, gte } from "drizzle-orm";

/* ============================================================
   GET /api/leaderboard?range=7&sort=clicks&userId=1
   
   Returns ranked leaderboard combining clicks, downloads, and
   earnings for every user, sorted by the requested metric.
   
   range : 1 | 7 | 30 | 0 (all time)
   sort  : clicks | downloads | earnings  (default: clicks)
   userId: (optional) to find current user's rank
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const range = parseInt(req.nextUrl.searchParams.get("range") || "7");
    const sort  = req.nextUrl.searchParams.get("sort") || "clicks";
    const userId = req.nextUrl.searchParams.get("userId");

    const since = range > 0 ? new Date(Date.now() - range * 86400000) : new Date(0);

    const dateFilter = range > 0
      ? sql`AND created_at >= ${since}`
      : sql``;

    // One query per metric, aggregated by user, then merge in JS.
    // This avoids complex multi-table joins with different date columns.

    // ── Clicks per user ──
    const clickRows = await db.execute(sql`
      SELECT user_id, count(*)::int AS total
      FROM referral_clicks
      WHERE 1=1 ${dateFilter}
      GROUP BY user_id
    `);

    // ── Downloads per user ──
    const dlRows = await db.execute(sql`
      SELECT user_id, count(*)::int AS total
      FROM video_downloads
      WHERE 1=1 ${dateFilter}
      GROUP BY user_id
    `);

    // ── Earnings per user ──
    const earnRows = await db.execute(sql`
      SELECT user_id, coalesce(sum(amount),0)::numeric(10,2) AS total
      FROM earnings
      WHERE 1=1 ${dateFilter}
      GROUP BY user_id
    `);

    // ── All users ──
    const allUsers = await db
      .select({ id: users.id, name: users.name, email: users.email, isAdmin: users.isAdmin })
      .from(users);

    // ── Merge ──
    type Row = { user_id: number; total: number | string };
    const clickMap  = new Map((clickRows.rows as Row[]).map(r => [r.user_id, Number(r.total)]));
    const dlMap     = new Map((dlRows.rows as Row[]).map(r => [r.user_id, Number(r.total)]));
    const earnMap   = new Map((earnRows.rows as Row[]).map(r => [r.user_id, Number(r.total)]));

    const board = allUsers.map(u => ({
      userId:    u.id,
      name:      u.name,
      email:     u.email,
      isAdmin:   u.isAdmin,
      clicks:    clickMap.get(u.id) ?? 0,
      downloads: dlMap.get(u.id) ?? 0,
      earnings:  earnMap.get(u.id) ?? 0,
    }));

    // ── Sort ──
    const sortKey = sort === "downloads" ? "downloads" : sort === "earnings" ? "earnings" : "clicks";
    board.sort((a, b) => {
      const diff = b[sortKey] - a[sortKey];
      if (diff !== 0) return diff;
      // secondary sort by the other metrics
      return (b.clicks + b.downloads + b.earnings) - (a.clicks + a.downloads + a.earnings);
    });

    // ── Assign ranks (skip users with zero everything) ──
    const ranked = board
      .filter(u => u.clicks > 0 || u.downloads > 0 || u.earnings > 0)
      .map((u, i) => ({ ...u, rank: i + 1 }));

    // ── Find current user's rank ──
    let currentUserRank: typeof ranked[number] | null = null;
    if (userId) {
      const uid = parseInt(userId);
      const found = ranked.find(u => u.userId === uid);
      if (found) {
        currentUserRank = found;
      } else {
        // User exists but has zero stats → rank them at the bottom
        const userInfo = allUsers.find(u => u.id === uid);
        if (userInfo) {
          currentUserRank = {
            userId: uid,
            name: userInfo.name,
            email: userInfo.email,
            isAdmin: userInfo.isAdmin,
            clicks: 0,
            downloads: 0,
            earnings: 0,
            rank: ranked.length + 1,
          };
        }
      }
    }

    return NextResponse.json({
      leaderboard: ranked.slice(0, 50), // top 50
      totalParticipants: ranked.length,
      currentUser: currentUserRank,
      sort: sortKey,
      range,
    });
  } catch (error) {
    console.error("Leaderboard error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
