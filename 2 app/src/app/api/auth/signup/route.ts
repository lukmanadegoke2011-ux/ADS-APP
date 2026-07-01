import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, referrals, wallets, transactions, appConfig, earnings } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { isAdminEmail } from "@/lib/auth";
import { createNotification, NotificationTemplates } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, referralCode } = body;

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
    }

    // Check existing user
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newReferralCode = nanoid(8);

    // Check if referral code is valid
    let referrerId: number | null = null;
    if (referralCode) {
      const referrer = await db.select().from(users).where(eq(users.referralCode, referralCode)).limit(1);
      if (referrer.length > 0) {
        referrerId = referrer[0].id;
      }
    }

    // Create user
    const [newUser] = await db.insert(users).values({
      name,
      email,
      password: hashedPassword,
      referralCode: newReferralCode,
      referredBy: referralCode || null,
      isAdmin: isAdminEmail(email),
    }).returning();

    // Create wallet for new user
    await db.insert(wallets).values({ userId: newUser.id });

    // Create referral record and credit reward to referrer
    if (referrerId && newUser) {
      await db.insert(referrals).values({
        referrerUserId: referrerId,
        referredUserId: newUser.id,
        rewardCredited: true,
      });

      // Get referral reward amount from config (default $1)
      const rewardConfig = await db
        .select()
        .from(appConfig)
        .where(eq(appConfig.key, "referral_reward_amount"))
        .limit(1);
      const rewardAmount = rewardConfig.length > 0 ? parseFloat(rewardConfig[0].value) : 1.00;

      // Get threshold config
      const thresholdConfig = await db
        .select()
        .from(appConfig)
        .where(eq(appConfig.key, "min_withdrawal_threshold"))
        .limit(1);
      const minThreshold = thresholdConfig.length > 0 ? parseFloat(thresholdConfig[0].value) : 10.00;

      // Credit reward to referrer's wallet
      const referrerWallet = await db
        .select()
        .from(wallets)
        .where(eq(wallets.userId, referrerId))
        .limit(1);

      if (referrerWallet.length > 0) {
        const currentBalance = parseFloat(referrerWallet[0].availableBalance);
        const currentTotalEarned = parseFloat(referrerWallet[0].totalEarned);
        const newBalance = currentBalance + rewardAmount;
        const newTotalEarned = currentTotalEarned + rewardAmount;

        await db.update(wallets).set({
          availableBalance: newBalance.toFixed(2),
          totalEarned: newTotalEarned.toFixed(2),
          updatedAt: new Date(),
        }).where(eq(wallets.userId, referrerId));

        // Create transaction ledger entry
        await db.insert(transactions).values({
          userId: referrerId,
          type: "referral_bonus",
          amount: rewardAmount.toFixed(2),
          balanceBefore: currentBalance.toFixed(2),
          balanceAfter: newBalance.toFixed(2),
          description: `Referral bonus for ${newUser.name} (${newUser.email})`,
          referenceId: newUser.id,
        });

        // 💰 Create completed earning record (already credited above)
        await db.insert(earnings).values({
          userId: referrerId,
          type: "referral_signup",
          amount: rewardAmount.toFixed(2),
          status: "completed",
          description: `Referral: ${newUser.name} signed up`,
          referenceId: newUser.id,
          completedAt: new Date(),
        });

        // 🔔 Send notification: New referral joined
        await createNotification(
          NotificationTemplates.referralJoined(referrerId, newUser.name)
        );

        // 🔔 Send notification: Bonus credited
        await createNotification(
          NotificationTemplates.referralBonus(referrerId, rewardAmount, newUser.name)
        );

        // 🔔 Check if they just reached the threshold
        if (currentBalance < minThreshold && newBalance >= minThreshold) {
          await createNotification(
            NotificationTemplates.walletThreshold(referrerId, newBalance)
          );
        }

      } else {
        // Create wallet for referrer if doesn't exist (edge case)
        await db.insert(wallets).values({
          userId: referrerId,
          availableBalance: rewardAmount.toFixed(2),
          totalEarned: rewardAmount.toFixed(2),
        });

        await db.insert(transactions).values({
          userId: referrerId,
          type: "referral_bonus",
          amount: rewardAmount.toFixed(2),
          balanceBefore: "0.00",
          balanceAfter: rewardAmount.toFixed(2),
          description: `Referral bonus for ${newUser.name} (${newUser.email})`,
          referenceId: newUser.id,
        });

        await db.insert(earnings).values({
          userId: referrerId,
          type: "referral_signup",
          amount: rewardAmount.toFixed(2),
          status: "completed",
          description: `Referral: ${newUser.name} signed up`,
          referenceId: newUser.id,
          completedAt: new Date(),
        });

        // 🔔 Send notifications
        await createNotification(
          NotificationTemplates.referralJoined(referrerId, newUser.name)
        );
        await createNotification(
          NotificationTemplates.referralBonus(referrerId, rewardAmount, newUser.name)
        );
      }
    }

    return NextResponse.json({
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        referralCode: newUser.referralCode,
        isAdmin: newUser.isAdmin,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
