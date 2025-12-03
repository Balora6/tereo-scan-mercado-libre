import { z } from "https://deno.land/x/zod@v3.21.4/mod.ts";

export const listingSchema = z.object({
  listingTitle: z.string().min(1, "listingTitle is required"),
  price: z.string().min(1, "price is required"),
  currency: z.string().min(1, "currency is required"),
  brand: z.string().min(1, "brand is required"),
  listingUrl: z.string().url("Invalid listingUrl"),
  allImages: z.array(z.string().url("Invalid image URL")).min(0, "at least one image is required"),
  itemId: z.string().min(1, "itemId is required"),
  marketplaceId: z.string().uuid("Invalid marketplace_uuid"),
  sellerName: z.string().min(1, "sellerName is required"),
  sellerPhotoUrl: z.string().optional(),
  sellerUrl: z.string().url("Invalid sellerUrl"),
  brandId: z.string().uuid("Invalid brand_uuid"),
});