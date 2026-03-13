import { z } from "zod";

export const footerSectionSchema = z.object({
  title: z.string().min(1),
});

export const footerLinkSchema = z.object({
  label: z.string().min(1),
  path: z.string().min(1),
});

export const socialLinksSchema = z.object({
  socialLinks: z.array(
    z.object({
      name: z.string().min(1),
      url: z.string().min(1),
    }),
  ),
});
