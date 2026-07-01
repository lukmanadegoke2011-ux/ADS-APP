import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { videos } from "@/db/schema";
import { eq } from "drizzle-orm";

/* ============================================================
   GET /api/downloads/file?videoId=X
   
   Download proxy — works on both serverless and traditional hosts.
   
   DB-stored video  → decode base64 from videoData column
   External URL     → proxy fetch with attachment header
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const videoId = req.nextUrl.searchParams.get("videoId");
    if (!videoId) {
      return NextResponse.json({ error: "videoId required" }, { status: 400 });
    }

    const result = await db
      .select({
        title: videos.title,
        videoUrl: videos.videoUrl,
        videoData: videos.videoData,
        videoMimeType: videos.videoMimeType,
      })
      .from(videos)
      .where(eq(videos.id, parseInt(videoId)))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const { title, videoUrl, videoData, videoMimeType } = result[0];
    const safeFilename = title.replace(/[^a-z0-9 ]/gi, "").replace(/\s+/g, "_") + ".mp4";

    // ── DB-stored video: decode from base64 ──
    if (videoData) {
      const buffer = Buffer.from(videoData, "base64");
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": videoMimeType || "video/mp4",
          "Content-Disposition": `attachment; filename="${safeFilename}"`,
          "Content-Length": buffer.byteLength.toString(),
        },
      });
    }

    // ── External URL: proxy fetch ──
    try {
      const upstream = await fetch(videoUrl, { redirect: "follow" });
      if (upstream.ok && upstream.body) {
        const contentType = upstream.headers.get("content-type") || "video/mp4";
        const contentLength = upstream.headers.get("content-length");

        const headers: Record<string, string> = {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${safeFilename}"`,
        };
        if (contentLength) headers["Content-Length"] = contentLength;

        return new NextResponse(upstream.body, { headers });
      }
    } catch {
      // proxy failed — fall through
    }

    // ── Fallback: redirect to source URL ──
    return NextResponse.redirect(videoUrl);
  } catch (error) {
    console.error("Download file error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
