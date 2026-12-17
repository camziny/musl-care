"use server";

import { db } from "@/server/db/schema";
import { getDbUser, getSession } from "@/server/session";

export type Role = "free" | "premium" | "lux" | "admin";

export async function requireRole(allowed: Role[]) {
  const session = await getSession();
  if (!session) {
    return { ok: false, reason: "unauthenticated" as const };
  }
  const userRoles = (session.user.role ?? "free").split(",");
  const isAllowed = userRoles.some((r) => allowed.includes(r as Role));
  if (!isAllowed) {
    return { ok: false, reason: "forbidden" as const };
  }
  return { ok: true as const };
}

export async function checkCareSeeker() {
  if (!(await getSession())) {
    return { 
      success: false, 
      error: "Not authenticated", 
      hasProfile: false 
    };
  }
  
  const user = await getDbUser();

  if (!user) {
    return { 
      success: false, 
      error: "User not found in database", 
      hasProfile: false 
    };
  }
  
  const careSeeker = await db.query.careSeekers.findFirst({
    where: (model, { eq }) => eq(model.userId, user.id),
  });
  
  if (!careSeeker) {
    return { 
      success: true, 
      hasProfile: false 
    };
  }
  
  return { 
    success: true, 
    hasProfile: true, 
    careSeekerId: careSeeker.id 
  };
} 