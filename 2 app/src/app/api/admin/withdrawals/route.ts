import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { withdrawals, wallets, transactions, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { createNotification, NotificationTemplates } from "@/lib/notifications";

/* ============================================================
   GET /api/admin/withdrawals
   Fetch all withdrawal requests with user info for admin review
   ============================================================ */
export async function GET() {
  try {
    const allWithdrawals = await db
      .select({
        id: withdrawals.id,
        userId: withdrawals.userId,
        amount: withdrawals.amount,
        status: withdrawals.status,
        paymentMethod: withdrawals.paymentMethod,
        paymentDetails: withdrawals.paymentDetails,
        rejectionReason: withdrawals.rejectionReason,
        adminNotes: withdrawals.adminNotes,
        createdAt: withdrawals.createdAt,
        reviewedAt: withdrawals.reviewedAt,
        userName: users.name,
        userEmail: users.email,
      })
      .from(withdrawals)
      .innerJoin(users, eq(withdrawals.userId, users.id))
      .orderBy(desc(withdrawals.createdAt));

    return NextResponse.json({
      withdrawals: allWithdrawals.map(w => ({
        ...w,
        amount: parseFloat(w.amount),
        paymentDetails: JSON.parse(w.paymentDetails),
      })),
    });
  } catch (error) {
    console.error("Admin withdrawals fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   PATCH /api/admin/withdrawals
   Approve or reject a withdrawal request
   ============================================================ */
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { withdrawalId, action, adminUserId, rejectionReason, adminNotes } = body;

    if (!withdrawalId || !action || !adminUserId) {
      return NextResponse.json(
        { error: "withdrawalId, action, and adminUserId are required" },
        { status: 400 }
      );
    }

    if (!["approve", "reject"].includes(action)) {
      return NextResponse.json(
        { error: "action must be 'approve' or 'reject'" },
        { status: 400 }
      );
    }

    // Get withdrawal request
    const withdrawalResult = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.id, withdrawalId))
      .limit(1);

    if (withdrawalResult.length === 0) {
      return NextResponse.json({ error: "Withdrawal not found" }, { status: 404 });
    }

    const withdrawal = withdrawalResult[0];

    if (withdrawal.status !== "pending") {
      return NextResponse.json(
        { error: "This withdrawal has already been processed" },
        { status: 400 }
      );
    }

    const userId = withdrawal.userId;
    const amount = parseFloat(withdrawal.amount);

    // Get user's wallet
    const walletResult = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, userId))
      .limit(1);

    if (walletResult.length === 0) {
      return NextResponse.json({ error: "User wallet not found" }, { status: 404 });
    }

    const wallet = walletResult[0];
    const pendingBalance = parseFloat(wallet.pendingBalance);
    const availableBalance = parseFloat(wallet.availableBalance);
    const totalWithdrawn = parseFloat(wallet.totalWithdrawn);

    if (action === "approve") {
      // APPROVE: Deduct from pending, add to totalWithdrawn
      const newPending = pendingBalance - amount;
      const newTotalWithdrawn = totalWithdrawn + amount;

      await db.update(wallets).set({
        pendingBalance: newPending.toFixed(2),
        totalWithdrawn: newTotalWithdrawn.toFixed(2),
        updatedAt: new Date(),
      }).where(eq(wallets.userId, userId));

      await db.update(withdrawals).set({
        status: "approved",
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
        adminNotes: adminNotes || null,
      }).where(eq(withdrawals.id, withdrawalId));

      // Create ledger entry
      await db.insert(transactions).values({
        userId,
        type: "withdrawal_approved",
        amount: (-amount).toFixed(2),
        balanceBefore: availableBalance.toFixed(2),
        balanceAfter: availableBalance.toFixed(2), // Available didn't change, pending did
        description: `Withdrawal approved - $${amount.toFixed(2)} sent via ${withdrawal.paymentMethod}`,
        referenceId: withdrawalId,
      });

      // 🔔 Notify user: Withdrawal approved
      await createNotification(
        NotificationTemplates.withdrawalApproved(userId, amount)
      );

      return NextResponse.json({
        success: true,
        message: "Withdrawal approved successfully",
      });

    } else {
      // REJECT: Return funds from pending to available
      if (!rejectionReason) {
        return NextResponse.json(
          { error: "Rejection reason is required" },
          { status: 400 }
        );
      }

      const newPending = pendingBalance - amount;
      const newAvailable = availableBalance + amount;

      await db.update(wallets).set({
        pendingBalance: newPending.toFixed(2),
        availableBalance: newAvailable.toFixed(2),
        updatedAt: new Date(),
      }).where(eq(wallets.userId, userId));

      await db.update(withdrawals).set({
        status: "rejected",
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
        rejectionReason,
        adminNotes: adminNotes || null,
      }).where(eq(withdrawals.id, withdrawalId));

      // Create ledger entry
      await db.insert(transactions).values({
        userId,
        type: "withdrawal_rejected",
        amount: amount.toFixed(2),
        balanceBefore: availableBalance.toFixed(2),
        balanceAfter: newAvailable.toFixed(2),
        description: `Withdrawal rejected - funds returned. Reason: ${rejectionReason}`,
        referenceId: withdrawalId,
      });

      // 🔔 Notify user: Withdrawal rejected
      await createNotification(
        NotificationTemplates.withdrawalRejected(userId, amount, rejectionReason)
      );

      return NextResponse.json({
        success: true,
        message: "Withdrawal rejected, funds returned to user",
      });
    }
  } catch (error) {
    console.error("Admin withdrawal action error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
