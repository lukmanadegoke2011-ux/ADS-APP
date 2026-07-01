import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { referrals, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const uid = parseInt(userId);

    // Total referrals
    const totalResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referrals)
      .where(eq(referrals.referrerUserId, uid));

    // Active referrals
    const activeResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referrals)
      .where(eq(referrals.referrerUserId, uid));

    // Get referred users details
    const referredUsers = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        createdAt: users.createdAt,
        isActive: referrals.isActive,
      })
      .from(referrals)
      .innerJoin(users, eq(referrals.referredUserId, users.id))
      .where(eq(referrals.referrerUserId, uid));

    return NextResponse.json({
      totalReferred: totalResult[0]?.count ?? 0,
      activeReferrals: activeResult[0]?.count ?? 0,
      referredUsers,
    });
  } catch (error) {
    console.error("Referrals error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
