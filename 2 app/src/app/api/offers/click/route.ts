import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { offerClicks, referralClicks, offers, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

/* ============================================================
   POST /api/offers/click
   Record that a user copied/shared an offer referral link.
   Writes to BOTH offer_clicks and referral_clicks for a
   unified click history, then increments offer.click_count.
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, offerId } = body;

    if (!userId || !offerId) {
      return NextResponse.json({ error: "userId and offerId required" }, { status: 400 });
    }

    // Resolve the user's referral code
    const userResult = await db
      .select({ referralCode: users.referralCode })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (userResult.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const referralCode = userResult[0].referralCode;

    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = req.headers.get("user-agent") || "";

    // Record in offer_clicks
    await db.insert(offerClicks).values({
      userId,
      referralCode,
      offerId,
      ipAddress,
      userAgent,
    });

    // Also record in the unified referral_clicks log
    await db.insert(referralClicks).values({
      userId,
      referralCode,
      offerId,
      ipAddress,
      userAgent,
      referer: "copy-link",
    });

    // Increment offer click count
    await db
      .update(offers)
      .set({ clickCount: sql`${offers.clickCount} + 1` })
      .where(eq(offers.id, offerId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Offer click error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
