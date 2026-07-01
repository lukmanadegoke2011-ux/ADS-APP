import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { earnings, offers } from "@/db/schema";
import { eq, desc, sql, and } from "drizzle-orm";

/* ============================================================
   GET /api/earnings?userId=X
   Fetch earnings stats and history for a user.
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }
    const uid = parseInt(userId);

    // ── Aggregated totals ──
    const totalResult = await db
      .select({ total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(eq(earnings.userId, uid));

    const pendingResult = await db
      .select({ total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(and(eq(earnings.userId, uid), eq(earnings.status, "pending")));

    const completedResult = await db
      .select({ total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(and(eq(earnings.userId, uid), eq(earnings.status, "completed")));

    const cancelledResult = await db
      .select({ total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(and(eq(earnings.userId, uid), eq(earnings.status, "cancelled")));

    // ── History with offer details ──
    const history = await db
      .select({
        id: earnings.id,
        type: earnings.type,
        amount: earnings.amount,
        status: earnings.status,
        description: earnings.description,
        referenceId: earnings.referenceId,
        createdAt: earnings.createdAt,
        completedAt: earnings.completedAt,
        offerTitle: offers.title,
      })
      .from(earnings)
      .leftJoin(offers, eq(earnings.referenceId, offers.id))
      .where(eq(earnings.userId, uid))
      .orderBy(desc(earnings.createdAt))
      .limit(100);

    // ── Count by type ──
    const countByType = await db
      .select({
        type: earnings.type,
        count: sql<number>`count(*)::int`,
        total: sql<string>`coalesce(sum(${earnings.amount}), 0)`,
      })
      .from(earnings)
      .where(eq(earnings.userId, uid))
      .groupBy(earnings.type);

    return NextResponse.json({
      totals: {
        all: parseFloat(totalResult[0]?.total ?? "0"),
        pending: parseFloat(pendingResult[0]?.total ?? "0"),
        completed: parseFloat(completedResult[0]?.total ?? "0"),
        cancelled: parseFloat(cancelledResult[0]?.total ?? "0"),
      },
      breakdown: countByType.map(r => ({
        type: r.type,
        count: r.count,
        total: parseFloat(r.total),
      })),
      history: history.map(h => ({
        ...h,
        amount: parseFloat(h.amount),
      })),
    });
  } catch (error) {
    console.error("Earnings fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
