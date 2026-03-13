import { z } from "zod";

export const navItemSchema = z.object({
  label: z.string().min(1),
  path: z.string().min(1),
  icon: z.string().optional(),
});

export const navSubpageSchema = z.object({
  label: z.string().min(1),
  path: z.string().min(1),
});

export const navBrandingSchema = z.object({
  logoUrl: z.string().min(1),
  logoAlt: z.string().optional(),
});
