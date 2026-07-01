import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { earnings, users, wallets, transactions } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";

/* ============================================================
   GET /api/admin/earnings
   Fetch all earnings records with user info for admin review.
   ============================================================ */
export async function GET() {
  try {
    const allEarnings = await db
      .select({
        id: earnings.id,
        userId: earnings.userId,
        type: earnings.type,
        amount: earnings.amount,
        status: earnings.status,
        description: earnings.description,
        referenceId: earnings.referenceId,
        createdAt: earnings.createdAt,
        completedAt: earnings.completedAt,
        userName: users.name,
        userEmail: users.email,
      })
      .from(earnings)
      .innerJoin(users, eq(earnings.userId, users.id))
      .orderBy(desc(earnings.createdAt));

    // Summary stats
    const pendingTotal = await db
      .select({ count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${earnings.amount}), 0)` })
      .from(earnings)
      .where(eq(earnings.status, "pending"));

    return NextResponse.json({
      earnings: allEarnings.map(e => ({ ...e, amount: parseFloat(e.amount) })),
      pendingCount: pendingTotal[0]?.count ?? 0,
      pendingAmount: parseFloat(pendingTotal[0]?.total ?? "0"),
    });
  } catch (error) {
    console.error("Admin earnings fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   PATCH /api/admin/earnings
   Approve or reject an earning.
   On approve → credit the user's wallet + create transaction.
   On reject → mark as cancelled, no wallet change.
   ============================================================ */
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { earningId, action } = body;

    if (!earningId || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "earningId and action (approve|reject) required" }, { status: 400 });
    }

    // Get the earning record
    const earningResult = await db.select().from(earnings).where(eq(earnings.id, earningId)).limit(1);
    if (earningResult.length === 0) {
      return NextResponse.json({ error: "Earning not found" }, { status: 404 });
    }

    const earning = earningResult[0];
    if (earning.status !== "pending") {
      return NextResponse.json({ error: "This earning has already been processed" }, { status: 400 });
    }

    const amount = parseFloat(earning.amount);

    if (action === "approve") {
      // Mark as completed
      await db.update(earnings).set({
        status: "completed",
        completedAt: new Date(),
      }).where(eq(earnings.id, earningId));

      // Credit wallet
      const walletResult = await db.select().from(wallets).where(eq(wallets.userId, earning.userId)).limit(1);

      if (walletResult.length > 0) {
        const w = walletResult[0];
        const currentBalance = parseFloat(w.availableBalance);
        const newBalance = currentBalance + amount;
        const newTotalEarned = parseFloat(w.totalEarned) + amount;

        await db.update(wallets).set({
          availableBalance: newBalance.toFixed(2),
          totalEarned: newTotalEarned.toFixed(2),
          updatedAt: new Date(),
        }).where(eq(wallets.userId, earning.userId));

        // Create transaction ledger entry
        await db.insert(transactions).values({
          userId: earning.userId,
          type: "referral_bonus",
          amount: amount.toFixed(2),
          balanceBefore: currentBalance.toFixed(2),
          balanceAfter: newBalance.toFixed(2),
          description: `Earning approved: ${earning.description || earning.type}`,
          referenceId: earningId,
        });
      } else {
        // Create wallet
        await db.insert(wallets).values({
          userId: earning.userId,
          availableBalance: amount.toFixed(2),
          totalEarned: amount.toFixed(2),
        });
      }

      return NextResponse.json({ success: true, message: "Earning approved and wallet credited" });

    } else {
      // Reject → cancelled
      await db.update(earnings).set({
        status: "cancelled",
        completedAt: new Date(),
      }).where(eq(earnings.id, earningId));

      return NextResponse.json({ success: true, message: "Earning rejected" });
    }
  } catch (error) {
    console.error("Admin earnings action error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
