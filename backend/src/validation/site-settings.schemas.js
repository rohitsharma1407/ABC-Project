import { z } from "zod";

const seoSchema = z.object({
  defaultTitle: z.string().min(1).optional(),
  defaultDescription: z.string().min(1).optional(),
});

export const updateSiteSettingsSchema = z.object({
  siteName: z.string().min(1).optional(),
  footerTagline: z.string().min(1).optional(),
  newsletterEnabled: z.boolean().optional(),
  newsletterTitle: z.string().min(1).optional(),
  newsletterPlaceholder: z.string().min(1).optional(),
  newsletterButtonText: z.string().min(1).optional(),
  seo: seoSchema.optional(),
});
