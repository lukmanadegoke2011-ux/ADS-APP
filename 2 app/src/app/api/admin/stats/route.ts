import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, videos, referralClicks, offers } from "@/db/schema";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    const totalUsersResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users);

    const totalVideosResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(videos);

    const totalDownloadsResult = await db
      .select({ total: sql<number>`coalesce(sum(download_count), 0)::int` })
      .from(videos);

    const totalClicksResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(referralClicks);

    const totalOffersResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(offers);

    return NextResponse.json({
      totalUsers: totalUsersResult[0]?.count ?? 0,
      totalVideos: totalVideosResult[0]?.count ?? 0,
      totalDownloads: totalDownloadsResult[0]?.total ?? 0,
      totalClicks: totalClicksResult[0]?.count ?? 0,
      totalOffers: totalOffersResult[0]?.count ?? 0,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
