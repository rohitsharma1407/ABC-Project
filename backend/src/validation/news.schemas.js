import { z } from "zod";

const statusEnum = z.enum(["draft", "published", "scheduled"]);
const isoDateTime = z.string().datetime({ offset: true });

export const createNewsSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  content: z.string().min(1),
  excerpt: z.string().optional(),
  category: z.string().optional(),
  author: z.string().optional(),
  tags: z.union([z.array(z.string()), z.string()]).optional(),
  coverImage: z.string().optional(),
  status: statusEnum.optional(),
  isFeatured: z.boolean().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  publishedAt: isoDateTime.nullable().optional(),
});

export const updateNewsSchema = createNewsSchema.partial();
