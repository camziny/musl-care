"use server";
import { requireUserOrRedirect } from "@/server/session";
import * as q from "@/server/db/queries";

export async function createForumPost(input: { categoryId: number; title: string; content: string; tags?: string[]; attachments?: any[] }) {
  await requireUserOrRedirect("/forum");
  return q.createForumPost(input);
}

export async function addForumComment(input: { postId: number; parentCommentId?: number | null; content: string }) {
  await requireUserOrRedirect("/forum");
  return q.addForumComment(input);
}

export async function toggleLikeComment(commentId: number) {
  await requireUserOrRedirect("/forum");
  return q.toggleLikeComment(commentId);
}

export async function reportContent(input: { targetType: "post" | "comment"; postId?: number; commentId?: number; reason: string }) {
  await requireUserOrRedirect("/forum");
  return q.reportContent(input);
}

export async function sendDirectMessage(recipientUserId: number, content: string) {
  await requireUserOrRedirect("/forum");
  return q.sendDirectMessage(recipientUserId, content);
}
