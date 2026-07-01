import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function verifyCredentials(email: string, password: string) {
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (result.length === 0) return null;
  const user = result[0];
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    referralCode: user.referralCode,
    isAdmin: user.isAdmin,
  };
}

export function isAdminEmail(email: string) {
  return email.toLowerCase() === "admin@gmail.com";
}
