import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { videos } from "@/db/schema";
import { eq } from "drizzle-orm";

/* ============================================================
   POST /api/upload
   Handle video file uploads.

   On serverless (Vercel/Netlify): stores the file as base64
   in the database, since there's no persistent filesystem.

   On local dev: also stores in DB for consistency.

   The video is then served back via GET /api/upload?videoId=X
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ["video/mp4", "video/webm", "video/ogg", "video/quicktime", "video/x-msvideo"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: MP4, WebM, OGG, MOV, AVI" },
        { status: 400 }
      );
    }

    // Validate file size (50MB max for DB storage)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 50MB for uploaded files." },
        { status: 400 }
      );
    }

    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");

    // Generate a unique identifier
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const filename = `upload_${timestamp}_${randomStr}`;

    // The "URL" for DB-stored videos points to our serve endpoint
    const publicUrl = `/api/upload?videoId=PENDING_${filename}`;

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename,
      size: file.size,
      type: file.type,
      // Pass base64 data back so the admin page can include it
      // when creating the video record
      _videoData: base64,
      _videoMimeType: file.type,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

/* ============================================================
   GET /api/upload?videoId=X
   Serve a DB-stored video file with proper headers.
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
        videoData: videos.videoData,
        videoMimeType: videos.videoMimeType,
      })
      .from(videos)
      .where(eq(videos.id, parseInt(videoId)))
      .limit(1);

    if (result.length === 0 || !result[0].videoData) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const { title, videoData, videoMimeType } = result[0];
    const buffer = Buffer.from(videoData, "base64");
    const safeFilename = title.replace(/[^a-z0-9 ]/gi, "").replace(/\s+/g, "_") + ".mp4";

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": videoMimeType || "video/mp4",
        "Content-Length": buffer.byteLength.toString(),
        "Content-Disposition": `inline; filename="${safeFilename}"`,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Serve video error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";
