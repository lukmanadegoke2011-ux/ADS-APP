import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallets, withdrawals, transactions, appConfig, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { createNotification, notifyAllAdmins, NotificationTemplates } from "@/lib/notifications";

/* ============================================================
   GET /api/wallet?userId=X
   Fetch user's wallet data including balance and threshold info
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const uid = parseInt(userId);

    // Get or create wallet
    let wallet = await db.select().from(wallets).where(eq(wallets.userId, uid)).limit(1);
    
    if (wallet.length === 0) {
      // Create wallet for user
      const [newWallet] = await db.insert(wallets).values({ userId: uid }).returning();
      wallet = [newWallet];
    }

    // Get minimum withdrawal threshold from config (default $10)
    const thresholdConfig = await db
      .select()
      .from(appConfig)
      .where(eq(appConfig.key, "min_withdrawal_threshold"))
      .limit(1);
    
    const minThreshold = thresholdConfig.length > 0 
      ? parseFloat(thresholdConfig[0].value) 
      : 10.00;

    // Get referral reward amount from config (default $1)
    const rewardConfig = await db
      .select()
      .from(appConfig)
      .where(eq(appConfig.key, "referral_reward_amount"))
      .limit(1);
    
    const rewardPerReferral = rewardConfig.length > 0 
      ? parseFloat(rewardConfig[0].value) 
      : 1.00;

    const w = wallet[0];
    const availableBalance = parseFloat(w.availableBalance);
    const pendingBalance = parseFloat(w.pendingBalance);
    const totalEarned = parseFloat(w.totalEarned);
    const totalWithdrawn = parseFloat(w.totalWithdrawn);

    // Calculate progress toward threshold
    const progress = Math.min((availableBalance / minThreshold) * 100, 100);
    const canWithdraw = availableBalance >= minThreshold;
    const amountNeeded = Math.max(minThreshold - availableBalance, 0);

    return NextResponse.json({
      wallet: {
        availableBalance,
        pendingBalance,
        totalEarned,
        totalWithdrawn,
      },
      threshold: {
        minimum: minThreshold,
        progress,
        canWithdraw,
        amountNeeded,
      },
      rewardPerReferral,
    });
  } catch (error) {
    console.error("Wallet fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   POST /api/wallet
   Create a withdrawal request
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, amount, paymentMethod, paymentDetails } = body;

    if (!userId || !amount || !paymentMethod || !paymentDetails) {
      return NextResponse.json(
        { error: "userId, amount, paymentMethod, and paymentDetails are required" },
        { status: 400 }
      );
    }

    const uid = parseInt(userId);
    const withdrawalAmount = parseFloat(amount);

    // Get user info for admin notification
    const userResult = await db.select().from(users).where(eq(users.id, uid)).limit(1);
    if (userResult.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const user = userResult[0];

    // Get wallet
    const walletResult = await db.select().from(wallets).where(eq(wallets.userId, uid)).limit(1);
    if (walletResult.length === 0) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    const wallet = walletResult[0];
    const availableBalance = parseFloat(wallet.availableBalance);

    // Get minimum threshold
    const thresholdConfig = await db
      .select()
      .from(appConfig)
      .where(eq(appConfig.key, "min_withdrawal_threshold"))
      .limit(1);
    const minThreshold = thresholdConfig.length > 0 ? parseFloat(thresholdConfig[0].value) : 10.00;

    // Validate withdrawal
    if (withdrawalAmount < minThreshold) {
      return NextResponse.json(
        { error: `Minimum withdrawal amount is $${minThreshold.toFixed(2)}` },
        { status: 400 }
      );
    }

    if (withdrawalAmount > availableBalance) {
      return NextResponse.json(
        { error: "Insufficient balance" },
        { status: 400 }
      );
    }

    // Check for existing pending withdrawal
    const pendingWithdrawals = await db
      .select()
      .from(withdrawals)
      .where(and(eq(withdrawals.userId, uid), eq(withdrawals.status, "pending")))
      .limit(1);

    if (pendingWithdrawals.length > 0) {
      return NextResponse.json(
        { error: "You already have a pending withdrawal request" },
        { status: 400 }
      );
    }

    // Create withdrawal request
    const [withdrawal] = await db.insert(withdrawals).values({
      userId: uid,
      amount: withdrawalAmount.toFixed(2),
      paymentMethod,
      paymentDetails: JSON.stringify(paymentDetails),
    }).returning();

    // Lock funds: move from available to pending
    const newAvailable = availableBalance - withdrawalAmount;
    const newPending = parseFloat(wallet.pendingBalance) + withdrawalAmount;

    await db.update(wallets).set({
      availableBalance: newAvailable.toFixed(2),
      pendingBalance: newPending.toFixed(2),
      updatedAt: new Date(),
    }).where(eq(wallets.userId, uid));

    // Create transaction ledger entry
    await db.insert(transactions).values({
      userId: uid,
      type: "withdrawal_request",
      amount: (-withdrawalAmount).toFixed(2),
      balanceBefore: availableBalance.toFixed(2),
      balanceAfter: newAvailable.toFixed(2),
      description: `Withdrawal request - ${paymentMethod}`,
      referenceId: withdrawal.id,
    });

    // 🔔 Notify user: Withdrawal submitted
    await createNotification(
      NotificationTemplates.withdrawalSubmitted(uid, withdrawalAmount)
    );

    // 🔔 Notify all admins: New withdrawal request
    await notifyAllAdmins(
      "admin_withdrawal_alert",
      "New Withdrawal Request 💰",
      `${user.name} (${user.email}) requested $${withdrawalAmount.toFixed(2)} withdrawal`,
      { userName: user.name, userEmail: user.email, amount: withdrawalAmount, withdrawalId: withdrawal.id }
    );

    return NextResponse.json({
      success: true,
      withdrawal: {
        id: withdrawal.id,
        amount: withdrawalAmount,
        status: "pending",
        paymentMethod,
      },
    });
  } catch (error) {
    console.error("Withdrawal request error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
