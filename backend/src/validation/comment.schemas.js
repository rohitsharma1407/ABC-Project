import { z } from "zod";

export const createCommentSchema = z.object({
  postId: z.number().int().optional(),
  postSlug: z.string().optional(),
  postTitle: z.string().optional(),
  authorName: z.string().min(1),
  authorEmail: z.string().email().optional().or(z.literal("")),
  content: z.string().min(1),
  status: z.enum(["pending", "approved", "rejected"]).optional(),
});

export const createPublicCommentSchema = z.object({
  postSlug: z.string().min(1),
  postTitle: z.string().optional(),
  authorName: z.string().min(2),
  authorEmail: z.string().email().optional().or(z.literal("")),
  content: z.string().min(5),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1).optional(),
  status: z.enum(["pending", "approved", "rejected"]).optional(),
});
