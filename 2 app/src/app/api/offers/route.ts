import { NextResponse } from "next/server";
import { db } from "@/db";
import { offers, videos } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

/* ============================================================
   GET /api/offers
   Fetch all ACTIVE offers for the user-facing Offers page.
   Joins with videos table when an offer has an associated video.
   ============================================================ */
export async function GET() {
  try {
    const activeOffers = await db
      .select({
        id: offers.id,
        title: offers.title,
        description: offers.description,
        category: offers.category,
        rewardAmount: offers.rewardAmount,
        destinationUrl: offers.destinationUrl,
        videoId: offers.videoId,
        isActive: offers.isActive,
        clickCount: offers.clickCount,
        startDate: offers.startDate,
        endDate: offers.endDate,
        createdAt: offers.createdAt,
      })
      .from(offers)
      .where(eq(offers.isActive, true))
      .orderBy(desc(offers.createdAt));

    // Fetch associated video titles
    const allVideos = await db
      .select({ id: videos.id, title: videos.title, videoUrl: videos.videoUrl })
      .from(videos);

    const videoMap = new Map(allVideos.map(v => [v.id, v]));

    const enriched = activeOffers.map(o => ({
      ...o,
      rewardAmount: parseFloat(o.rewardAmount),
      video: o.videoId ? videoMap.get(o.videoId) || null : null,
    }));

    return NextResponse.json({ offers: enriched });
  } catch (error) {
    console.error("Offers fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
