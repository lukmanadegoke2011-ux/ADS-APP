import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, withdrawals } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

/* ============================================================
   GET /api/wallet/transactions?userId=X
   Fetch user's transaction history and withdrawal requests
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const uid = parseInt(userId);

    // Get transactions (ledger entries)
    const txHistory = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, uid))
      .orderBy(desc(transactions.createdAt))
      .limit(50);

    // Get withdrawal requests
    const withdrawalHistory = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.userId, uid))
      .orderBy(desc(withdrawals.createdAt))
      .limit(20);

    return NextResponse.json({
      transactions: txHistory.map(tx => ({
        id: tx.id,
        type: tx.type,
        amount: parseFloat(tx.amount),
        balanceBefore: parseFloat(tx.balanceBefore),
        balanceAfter: parseFloat(tx.balanceAfter),
        description: tx.description,
        createdAt: tx.createdAt,
      })),
      withdrawals: withdrawalHistory.map(w => ({
        id: w.id,
        amount: parseFloat(w.amount),
        status: w.status,
        paymentMethod: w.paymentMethod,
        rejectionReason: w.rejectionReason,
        createdAt: w.createdAt,
        reviewedAt: w.reviewedAt,
      })),
    });
  } catch (error) {
    console.error("Transaction history error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
