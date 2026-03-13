import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["viewer", "editor", "admin"]).optional(),
  status: z.enum(["active", "blocked"]).optional(),
  source: z.string().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  role: z.enum(["viewer", "editor", "admin"]).optional(),
  status: z.enum(["active", "blocked"]).optional(),
  source: z.string().optional(),
  lastActiveAt: z.string().datetime({ offset: true }).optional(),
});
