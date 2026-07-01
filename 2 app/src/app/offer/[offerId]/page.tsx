import { redirect } from "next/navigation";
import { db } from "@/db";
import { offers, users, offerClicks, referralClicks } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { headers } from "next/headers";

/* ============================================================
   /offer/{offer_id}?ref={user_referral_code}

   Server-side redirect page that:
   1. Looks up the offer by ID.
   2. Resolves the ?ref= code to a user.
   3. Records clicks in BOTH offer_clicks and referral_clicks
      with the referral code, offer ID, user ID and timestamp.
   4. Increments the offer's global click_count.
   5. Redirects the visitor to the destination URL.
   ============================================================ */
export default async function OfferRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ offerId: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const { offerId } = await params;
  const { ref } = await searchParams;

  const oid = parseInt(offerId, 10);
  if (isNaN(oid)) redirect("/");

  // Fetch offer
  const offerResult = await db
    .select()
    .from(offers)
    .where(eq(offers.id, oid))
    .limit(1);

  if (offerResult.length === 0 || !offerResult[0].isActive) redirect("/");

  const offer = offerResult[0];
  const destination = offer.destinationUrl || "/";

  // Resolve referral code → user
  let referrerUserId: number | null = null;
  const referralCode = ref || "";

  if (ref) {
    const userResult = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.referralCode, ref))
      .limit(1);
    if (userResult.length > 0) {
      referrerUserId = userResult[0].id;
    }
  }

  // Record clicks
  if (referrerUserId && referralCode) {
    const h = await headers();
    const ipAddress =
      h.get("x-forwarded-for")?.split(",")[0] ||
      h.get("x-real-ip") ||
      "unknown";
    const userAgent = h.get("user-agent") || "";

    // Write to offer_clicks
    await db.insert(offerClicks).values({
      userId: referrerUserId,
      referralCode,
      offerId: oid,
      ipAddress,
      userAgent,
    });

    // Write to unified referral_clicks log
    await db.insert(referralClicks).values({
      userId: referrerUserId,
      referralCode,
      offerId: oid,
      ipAddress,
      userAgent,
      referer: "offer-redirect",
    });

    // Increment offer click count
    await db
      .update(offers)
      .set({ clickCount: sql`${offers.clickCount} + 1` })
      .where(eq(offers.id, oid));
  }

  redirect(destination);
}
