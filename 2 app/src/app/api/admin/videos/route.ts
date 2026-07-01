import { NextResponse } from "next/server";
import { db } from "@/db";
import { videos } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    // Exclude videoData blob to keep response small
    const allVideos = await db
      .select({
        id: videos.id,
        title: videos.title,
        description: videos.description,
        tags: videos.tags,
        videoUrl: videos.videoUrl,
        thumbnailUrl: videos.thumbnailUrl,
        isActive: videos.isActive,
        downloadCount: videos.downloadCount,
        createdAt: videos.createdAt,
      })
      .from(videos)
      .orderBy(desc(videos.createdAt));
    return NextResponse.json({ videos: allVideos });
  } catch (error) {
    console.error("Admin videos error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
