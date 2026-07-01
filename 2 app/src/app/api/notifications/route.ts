import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";

/* ============================================================
   GET /api/notifications?userId=X
   Fetch user's notifications with unread count
   ============================================================ */
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const uid = parseInt(userId);

    // Fetch all notifications for user, ordered by date
    const userNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, uid))
      .orderBy(desc(notifications.createdAt))
      .limit(100);

    // Count unread
    const unreadResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, uid), eq(notifications.isRead, false)));

    const unreadCount = unreadResult[0]?.count ?? 0;

    // Group by date for UI sections
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

    const grouped = {
      today: [] as typeof userNotifications,
      yesterday: [] as typeof userNotifications,
      earlier: [] as typeof userNotifications,
    };

    userNotifications.forEach(n => {
      const nDate = new Date(n.createdAt);
      if (nDate >= today) {
        grouped.today.push(n);
      } else if (nDate >= yesterday) {
        grouped.yesterday.push(n);
      } else {
        grouped.earlier.push(n);
      }
    });

    return NextResponse.json({
      notifications: userNotifications.map(n => ({
        ...n,
        metadata: n.metadata ? JSON.parse(n.metadata) : null,
      })),
      grouped: {
        today: grouped.today.map(n => ({ ...n, metadata: n.metadata ? JSON.parse(n.metadata) : null })),
        yesterday: grouped.yesterday.map(n => ({ ...n, metadata: n.metadata ? JSON.parse(n.metadata) : null })),
        earlier: grouped.earlier.map(n => ({ ...n, metadata: n.metadata ? JSON.parse(n.metadata) : null })),
      },
      unreadCount,
    });
  } catch (error) {
    console.error("Notifications fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   POST /api/notifications
   Create a new notification (used internally by other APIs)
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, type, title, message, metadata, actionUrl } = body;

    if (!userId || !type || !title || !message) {
      return NextResponse.json(
        { error: "userId, type, title, and message are required" },
        { status: 400 }
      );
    }

    const [notification] = await db.insert(notifications).values({
      userId,
      type,
      title,
      message,
      metadata: metadata ? JSON.stringify(metadata) : null,
      actionUrl: actionUrl || null,
    }).returning();

    return NextResponse.json({ notification });
  } catch (error) {
    console.error("Create notification error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   PATCH /api/notifications
   Mark notifications as read (single or all)
   ============================================================ */
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, notificationId, markAllRead } = body;

    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    if (markAllRead) {
      // Mark all as read
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, userId));
    } else if (notificationId) {
      // Mark single notification as read
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, userId)
        ));
    } else {
      return NextResponse.json({ error: "notificationId or markAllRead required" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update notification error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/* ============================================================
   DELETE /api/notifications
   Delete a notification (dismiss)
   ============================================================ */
export async function DELETE(req: NextRequest) {
  try {
    const notificationId = req.nextUrl.searchParams.get("id");
    const userId = req.nextUrl.searchParams.get("userId");

    if (!notificationId || !userId) {
      return NextResponse.json({ error: "id and userId required" }, { status: 400 });
    }

    await db
      .delete(notifications)
      .where(and(
        eq(notifications.id, parseInt(notificationId)),
        eq(notifications.userId, parseInt(userId))
      ));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete notification error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
