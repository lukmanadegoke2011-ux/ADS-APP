import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { offers, videos } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

/* ============================================================
   GET /api/admin/offers
   Fetch ALL offers (active + inactive) for admin management.
   ============================================================ */
export async function GET() {
  try {
    const allOffers = await db
      .select()
      .from(offers)
      .orderBy(desc(offers.createdAt));

    const allVideos = await db
      .select({ id: videos.id, title: videos.title })
      .from(videos);

    const videoMap = new Map(allVideos.map(v => [v.id, v.title]));

    const enriched = allOffers.map(o => ({
      ...o,
      rewardAmount: parseFloat(o.rewardAmount),
      videoTitle: o.videoId ? videoMap.get(o.videoId) || null : null,
    }));

    return NextResponse.json({ offers: enriched });
  } catch (error) {
    console.error("Admin offers fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   POST /api/admin/offers
   Create a new offer.
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description, category, rewardAmount, destinationUrl, videoId, endDate } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const [newOffer] = await db.insert(offers).values({
      title,
      description: description || null,
      category: category || "general",
      rewardAmount: (parseFloat(rewardAmount) || 0).toFixed(2),
      destinationUrl: destinationUrl || null,
      videoId: videoId ? parseInt(videoId) : null,
      endDate: endDate ? new Date(endDate) : null,
    }).returning();

    return NextResponse.json({ offer: { ...newOffer, rewardAmount: parseFloat(newOffer.rewardAmount) } });
  } catch (error) {
    console.error("Admin offer create error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
