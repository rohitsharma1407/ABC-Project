import { z } from "zod";

const placementSchema = z.object({
  key: z.string().min(1),
  label: z.string().optional(),
  enabled: z.boolean().optional(),
  slotId: z.string().optional(),
  format: z.string().optional(),
  fullWidthResponsive: z.boolean().optional(),
});

export const updateAdsSchema = z.object({
  adsenseEnabled: z.boolean().optional(),
  adsenseClientId: z.string().optional(),
  autoAdsEnabled: z.boolean().optional(),
  placements: z.array(placementSchema).optional(),
});
