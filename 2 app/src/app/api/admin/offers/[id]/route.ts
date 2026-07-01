import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { eq } from "drizzle-orm";

/* ============================================================
   PATCH /api/admin/offers/[id]
   Update an offer (edit fields or toggle active/inactive).
   ============================================================ */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const oid = parseInt(id);

    const updateData: Record<string, unknown> = {};

    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.category !== undefined) updateData.category = body.category;
    if (body.rewardAmount !== undefined)
      updateData.rewardAmount = (parseFloat(body.rewardAmount) || 0).toFixed(2);
    if (body.destinationUrl !== undefined) updateData.destinationUrl = body.destinationUrl;
    if (body.videoId !== undefined)
      updateData.videoId = body.videoId ? parseInt(body.videoId) : null;
    if (body.isActive !== undefined) updateData.isActive = body.isActive;
    if (body.endDate !== undefined)
      updateData.endDate = body.endDate ? new Date(body.endDate) : null;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    await db.update(offers).set(updateData).where(eq(offers.id, oid));

    const [updated] = await db.select().from(offers).where(eq(offers.id, oid)).limit(1);

    return NextResponse.json({
      offer: { ...updated, rewardAmount: parseFloat(updated.rewardAmount) },
    });
  } catch (error) {
    console.error("Admin offer update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   DELETE /api/admin/offers/[id]
   Delete an offer permanently.
   ============================================================ */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.delete(offers).where(eq(offers.id, parseInt(id)));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin offer delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
