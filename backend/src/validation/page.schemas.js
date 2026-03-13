import { z } from "zod";

const statusEnum = z.enum(["draft", "published", "archived"]);
const isoDateTime = z.string().datetime({ offset: true });

const landingFaqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

const landingConfigSchema = z.object({
  examKey: z.string().optional(),
  examName: z.string().optional(),
  stateKey: z.string().optional(),
  stateName: z.string().optional(),
  categoryKey: z.string().optional(),
  categoryName: z.string().optional(),
  year: z.number().int().optional(),
  statusType: z.string().optional(),
  statusLabel: z.string().optional(),
  statusNote: z.string().optional(),
  primaryDate: isoDateTime.nullable().optional(),
  ctaLabel: z.string().optional(),
  faqItems: z.array(landingFaqSchema).optional(),
});

export const createPageSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1).optional(),
  content: z.string().min(1),
  description: z.string().optional(),
  pageType: z.enum(["page", "custom"]).optional(),
  navLink: z.string().optional(),
  category: z.string().optional(),
  author: z.string().optional(),
  tags: z.array(z.string()).optional(),
  coverImage: z.string().optional(),
  status: statusEnum.optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  seoKeywords: z.string().optional(),
  landingConfig: landingConfigSchema.nullable().optional(),
  publishedAt: isoDateTime.nullable().optional(),
});

export const updatePageSchema = createPageSchema.partial();
