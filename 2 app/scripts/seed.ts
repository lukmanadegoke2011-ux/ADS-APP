/* ============================================================
   Database Seed Script
   
   Run after first deploy to create the admin user and sample data:
   
     npx tsx scripts/seed.ts
   
   Requires DATABASE_URL in .env or .env.local
   ============================================================ */

import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import {
  users, wallets, videos, offers, appConfig, notifications,
} from "../src/db/schema";
import { eq } from "drizzle-orm";

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");

  const pool = new Pool({
    connectionString: url,
    ssl: url.includes("sslmode=require") || url.includes("neon.tech")
      ? { rejectUnauthorized: false }
      : undefined,
  });
  const db = drizzle(pool);

  console.log("🌱 Seeding database...");

  // ── App config ──
  await db.insert(appConfig).values([
    { key: "min_withdrawal_threshold", value: "10.00", description: "Minimum amount to withdraw" },
    { key: "referral_reward_amount", value: "1.00", description: "Reward per referral signup" },
  ]).onConflictDoNothing();
  console.log("  ✓ App config");

  // ── Admin user ──
  const existing = await db.select().from(users).where(eq(users.email, "admin@gmail.com")).limit(1);
  if (existing.length === 0) {
    const hash = await bcrypt.hash("admin123", 10);
    const [admin] = await db.insert(users).values({
      name: "Admin User",
      email: "admin@gmail.com",
      password: hash,
      referralCode: "ADMIN001",
      isAdmin: true,
    }).returning();

    await db.insert(wallets).values({ userId: admin.id, availableBalance: "25.00", totalEarned: "25.00" });

    await db.insert(notifications).values({
      userId: admin.id,
      type: "system_alert",
      title: "Welcome to AffiliateHub! 📢",
      message: "Start sharing your referral link to earn rewards.",
      isRead: false,
    });

    console.log("  ✓ Admin user (admin@gmail.com / admin123)");
  } else {
    console.log("  ⊘ Admin user already exists");
  }

  // ── Sample videos (external URLs) ──
  const videoCount = await db.select().from(videos).limit(1);
  if (videoCount.length === 0) {
    await db.insert(videos).values([
      { title: "Summer Fashion Collection 2024", description: "Discover the hottest trends this summer.", tags: "fashion,summer,trends", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4", downloadCount: 124 },
      { title: "TechPro Wireless Earbuds Launch", description: "Crystal clear audio with noise-cancelling.", tags: "tech,audio,earbuds", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4", downloadCount: 89 },
      { title: "FreshBite Organic Snacks", description: "All-natural organic snacks.", tags: "food,organic,health", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4", downloadCount: 56 },
      { title: "CloudFit Fitness App", description: "Your personal AI trainer.", tags: "fitness,app,health", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4", downloadCount: 203 },
    ]);
    console.log("  ✓ Sample videos");
  }

  // ── Sample offers ──
  const offerCount = await db.select().from(offers).limit(1);
  if (offerCount.length === 0) {
    await db.insert(offers).values([
      { title: "TechPro Earbuds Campaign", description: "Promote our new earbuds.", category: "tech", rewardAmount: "2.50", destinationUrl: "https://example.com/techpro", isActive: true, clickCount: 34, endDate: new Date(Date.now() + 30 * 86400000) },
      { title: "CloudFit Summer Challenge", description: "Share the CloudFit app.", category: "health", rewardAmount: "1.75", destinationUrl: "https://example.com/cloudfit", isActive: true, clickCount: 89, endDate: new Date(Date.now() + 60 * 86400000) },
      { title: "FreshBite Snack Box Launch", description: "Drive sign-ups for organic snack box.", category: "lifestyle", rewardAmount: "3.00", destinationUrl: "https://example.com/freshbite", isActive: true, clickCount: 12, endDate: new Date(Date.now() + 14 * 86400000) },
      { title: "FinanceGuru Pro Trial", description: "Promote the budgeting tool trial.", category: "finance", rewardAmount: "5.00", destinationUrl: "https://example.com/financeguru", isActive: true, clickCount: 156 },
    ]);
    console.log("  ✓ Sample offers");
  }

  console.log("\n✅ Seed complete!\n");
  await pool.end();
}

seed().catch(console.error);
