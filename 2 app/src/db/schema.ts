import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  decimal,
  pgEnum,
} from "drizzle-orm/pg-core";

/* ============================================================
   ENUMS
   ============================================================ */

// Withdrawal request status lifecycle
export const withdrawalStatusEnum = pgEnum("withdrawal_status", [
  "pending",   // User submitted, awaiting admin review
  "approved",  // Admin approved, funds sent
  "rejected",  // Admin rejected, funds returned to balance
]);

// Transaction types for the ledger
export const transactionTypeEnum = pgEnum("transaction_type", [
  "referral_bonus",      // Earned from successful referral
  "withdrawal_request",  // Balance locked for withdrawal
  "withdrawal_approved", // Withdrawal completed
  "withdrawal_rejected", // Funds returned after rejection
  "admin_adjustment",    // Manual adjustment by admin
]);

// Notification types for categorization
export const notificationTypeEnum = pgEnum("notification_type", [
  "referral_joined",       // Someone joined using their referral
  "referral_bonus",        // Bonus credited for referral
  "withdrawal_submitted",  // User submitted withdrawal
  "withdrawal_approved",   // Withdrawal approved by admin
  "withdrawal_rejected",   // Withdrawal rejected by admin
  "wallet_threshold",      // User reached withdrawal threshold
  "new_videos",            // New videos available
  "system_alert",          // General system notification
  "admin_withdrawal_alert", // Admin: new withdrawal request
]);

/* ============================================================
   USERS TABLE
   ============================================================ */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password").notNull(),
  referralCode: varchar("referral_code", { length: 20 }).notNull().unique(),
  referredBy: varchar("referred_by", { length: 20 }),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   WALLETS TABLE
   Stores user's current available and pending balances.
   - availableBalance: funds ready for withdrawal
   - pendingBalance: funds locked in pending withdrawal requests
   ============================================================ */
export const wallets = pgTable("wallets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique(),
  availableBalance: decimal("available_balance", { precision: 10, scale: 2 }).default("0.00").notNull(),
  pendingBalance: decimal("pending_balance", { precision: 10, scale: 2 }).default("0.00").notNull(),
  totalEarned: decimal("total_earned", { precision: 10, scale: 2 }).default("0.00").notNull(),
  totalWithdrawn: decimal("total_withdrawn", { precision: 10, scale: 2 }).default("0.00").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/* ============================================================
   TRANSACTIONS TABLE (Ledger)
   Immutable record of all balance changes for audit trail.
   ============================================================ */
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: transactionTypeEnum("type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  balanceBefore: decimal("balance_before", { precision: 10, scale: 2 }).notNull(),
  balanceAfter: decimal("balance_after", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  referenceId: integer("reference_id"), // Links to withdrawal_id or referral_id
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   WITHDRAWALS TABLE
   Tracks withdrawal requests and their lifecycle.
   ============================================================ */
export const withdrawals = pgTable("withdrawals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: withdrawalStatusEnum("status").default("pending").notNull(),
  
  // Payment method details (JSON-like structure in text for flexibility)
  paymentMethod: varchar("payment_method", { length: 50 }).notNull(), // paypal, bank, crypto
  paymentDetails: text("payment_details").notNull(), // JSON: { email, accountNumber, walletAddress, etc. }
  
  // Admin action tracking
  reviewedBy: integer("reviewed_by"),      // Admin user ID
  reviewedAt: timestamp("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  adminNotes: text("admin_notes"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   VIDEOS TABLE
   ============================================================ */
export const videos = pgTable("videos", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  tags: varchar("tags", { length: 500 }),
  videoUrl: text("video_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  videoData: text("video_data"),         // base64-encoded file for serverless (null for external URLs)
  videoMimeType: varchar("video_mime_type", { length: 100 }),
  isActive: boolean("is_active").default(true).notNull(),
  downloadCount: integer("download_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   REFERRALS TABLE
   ============================================================ */
export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerUserId: integer("referrer_user_id").notNull(),
  referredUserId: integer("referred_user_id").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  rewardCredited: boolean("reward_credited").default(false).notNull(), // Track if bonus was given
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   APP CONFIGURATION
   Store dynamic app settings like referral reward amount,
   minimum withdrawal threshold, etc.
   ============================================================ */
export const appConfig = pgTable("app_config", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/* ============================================================
   NOTIFICATIONS TABLE
   Stores user notifications with read state and categorization.
   ============================================================ */
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: notificationTypeEnum("type").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  metadata: text("metadata"), // JSON string for extra data (e.g., referrer name, amount)
  actionUrl: varchar("action_url", { length: 255 }), // Optional deep link
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   VIDEO DOWNLOADS TABLE
   Tracks every video download by user for analytics.
   ============================================================ */
export const videoDownloads = pgTable("video_downloads", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  videoId: integer("video_id").notNull(),
  offerId: integer("offer_id"),  // Links download to a specific offer
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   REFERRAL CLICKS TABLE
   Tracks clicks on user referral links.
   ============================================================ */
export const referralClicks = pgTable("referral_clicks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),       // The user who owns the referral link
  referralCode: varchar("referral_code", { length: 20 }).notNull(),
  offerId: integer("offer_id"),               // Optional: which offer was shared
  videoId: integer("video_id"),               // Optional: which video was shared
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  referer: text("referer"),
  converted: boolean("converted").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   OFFERS TABLE
   Promotional offers/campaigns users can participate in.
   ============================================================ */
export const offers = pgTable("offers", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }).default("general").notNull(),
  rewardAmount: decimal("reward_amount", { precision: 10, scale: 2 }).default("0.00").notNull(),
  destinationUrl: text("destination_url"), // Where referral clicks redirect to
  videoId: integer("video_id"), // Associated promotional video
  isActive: boolean("is_active").default(true).notNull(),
  clickCount: integer("click_count").default(0).notNull(),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   OFFER CLICKS TABLE
   Tracks clicks on offer referral links per user.
   ============================================================ */
export const offerClicks = pgTable("offer_clicks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  referralCode: varchar("referral_code", { length: 20 }).notNull(),
  offerId: integer("offer_id").notNull(),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  converted: boolean("converted").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ============================================================
   EARNINGS TABLE
   Tracks user earnings from various activities.
   ============================================================ */
export const earningsTypeEnum = pgEnum("earnings_type", [
  "referral_signup",  // Someone signed up using their link
  "offer_click",      // Click on offer referral link
  "video_download",   // Bonus for video downloads
  "bonus",            // Admin bonus
]);

export const earningsStatusEnum = pgEnum("earnings_status", [
  "pending",    // Awaiting confirmation
  "completed",  // Confirmed and added to wallet
  "cancelled",  // Cancelled/reversed
]);

export const earnings = pgTable("earnings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: earningsTypeEnum("type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: earningsStatusEnum("status").default("pending").notNull(),
  description: text("description"),
  referenceId: integer("reference_id"), // Link to offer_id, referral_id, etc.
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});
