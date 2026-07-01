import { db } from "@/db";
import { notifications, users } from "@/db/schema";
import { eq } from "drizzle-orm";

type NotificationType = 
  | "referral_joined"
  | "referral_bonus"
  | "withdrawal_submitted"
  | "withdrawal_approved"
  | "withdrawal_rejected"
  | "wallet_threshold"
  | "new_videos"
  | "system_alert"
  | "admin_withdrawal_alert";

interface NotificationPayload {
  userId: number;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
  actionUrl?: string;
}

/* ============================================================
   Create a notification for a user
   ============================================================ */
export async function createNotification(payload: NotificationPayload) {
  try {
    const [notification] = await db.insert(notifications).values({
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
      actionUrl: payload.actionUrl || null,
    }).returning();

    return notification;
  } catch (error) {
    console.error("Failed to create notification:", error);
    return null;
  }
}

/* ============================================================
   Notify all admins (for withdrawal requests, etc.)
   ============================================================ */
export async function notifyAllAdmins(
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
) {
  try {
    const admins = await db.select().from(users).where(eq(users.isAdmin, true));
    
    const notificationPromises = admins.map(admin =>
      createNotification({
        userId: admin.id,
        type,
        title,
        message,
        metadata,
        actionUrl: "/admin-withdrawals",
      })
    );

    await Promise.all(notificationPromises);
  } catch (error) {
    console.error("Failed to notify admins:", error);
  }
}

/* ============================================================
   Pre-defined notification templates
   ============================================================ */
export const NotificationTemplates = {
  referralJoined: (referrerUserId: number, newUserName: string) => ({
    userId: referrerUserId,
    type: "referral_joined" as NotificationType,
    title: "New Referral! 🎉",
    message: `${newUserName} joined using your referral link!`,
    metadata: { newUserName },
    actionUrl: "/referrals",
  }),

  referralBonus: (userId: number, amount: number, referredName: string) => ({
    userId,
    type: "referral_bonus" as NotificationType,
    title: "Bonus Credited! 💰",
    message: `$${amount.toFixed(2)} added to your wallet for referring ${referredName}`,
    metadata: { amount, referredName },
    actionUrl: "/wallet",
  }),

  withdrawalSubmitted: (userId: number, amount: number) => ({
    userId,
    type: "withdrawal_submitted" as NotificationType,
    title: "Withdrawal Submitted",
    message: `Your withdrawal request for $${amount.toFixed(2)} is pending review`,
    metadata: { amount },
    actionUrl: "/wallet",
  }),

  withdrawalApproved: (userId: number, amount: number) => ({
    userId,
    type: "withdrawal_approved" as NotificationType,
    title: "Withdrawal Approved! 💸",
    message: `Your withdrawal of $${amount.toFixed(2)} has been approved and sent!`,
    metadata: { amount },
    actionUrl: "/wallet",
  }),

  withdrawalRejected: (userId: number, amount: number, reason: string) => ({
    userId,
    type: "withdrawal_rejected" as NotificationType,
    title: "Withdrawal Rejected",
    message: `Your withdrawal of $${amount.toFixed(2)} was rejected. Reason: ${reason}`,
    metadata: { amount, reason },
    actionUrl: "/wallet",
  }),

  walletThreshold: (userId: number, balance: number) => ({
    userId,
    type: "wallet_threshold" as NotificationType,
    title: "Withdrawal Unlocked! 🔓",
    message: `Your balance of $${balance.toFixed(2)} has reached the minimum threshold. You can now withdraw!`,
    metadata: { balance },
    actionUrl: "/wallet",
  }),

  adminWithdrawalAlert: (userName: string, userEmail: string, amount: number) => ({
    type: "admin_withdrawal_alert" as NotificationType,
    title: "New Withdrawal Request",
    message: `${userName} (${userEmail}) requested $${amount.toFixed(2)} withdrawal`,
    metadata: { userName, userEmail, amount },
  }),

  newVideos: (userId: number, count: number) => ({
    userId,
    type: "new_videos" as NotificationType,
    title: "New Videos Available! 🎬",
    message: `${count} new high-reward video ad${count > 1 ? "s are" : " is"} now available to download`,
    metadata: { count },
    actionUrl: "/feed",
  }),
};
