import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { videos } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
// Note: GET excludes videoData to keep responses small

export async function GET() {
  try {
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
      .where(eq(videos.isActive, true))
      .orderBy(desc(videos.createdAt));
    return NextResponse.json({ videos: allVideos });
  } catch (error) {
    console.error("Get videos error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description, tags, videoUrl, thumbnailUrl, videoData, videoMimeType } = body;

    if (!title || !videoUrl) {
      return NextResponse.json({ error: "Title and video URL are required" }, { status: 400 });
    }

    const [newVideo] = await db.insert(videos).values({
      title,
      description: description || null,
      tags: tags || null,
      videoUrl,
      thumbnailUrl: thumbnailUrl || null,
      videoData: videoData || null,
      videoMimeType: videoMimeType || null,
    }).returning();

    // If video data was stored in DB, update the URL to point to the serve endpoint
    if (videoData && newVideo) {
      const serveUrl = `/api/upload?videoId=${newVideo.id}`;
      await db.update(videos).set({ videoUrl: serveUrl }).where(eq(videos.id, newVideo.id));
      newVideo.videoUrl = serveUrl;
    }

    return NextResponse.json({ video: newVideo });
  } catch (error) {
    console.error("Create video error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
