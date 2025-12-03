import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import { createHash } from "node:crypto";
import { IListingResponse, IPriceHistory } from "./type.ts";
import { createListingHistory } from "../listing_history/listing.history.service.ts";
import { ListingHistoryActionType } from "../../utils/constants.ts";
import { createListingHistoryMapStatus } from "../listing_history/listing.history.mapstatus.service.ts";
import { type Request } from "express";

function normalizeString(str: string | null | undefined): string {
  if (!str) return "";
  return str.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function isDuplicateListing(
  req: Request,
  listing: {
    listing_title: string;
    item_number: string;
    price: string;
  },
  seller_uuid: string,
  marketplace_uuid: string,
  brand_uuid: string,
): Promise<
  {
    isDuplicate: boolean;
    listingUuid?: string | null;
    price_history?: IPriceHistory[] | null;
    price?: number | null;
    map_compliance_status?: string | null;
  }
> {
  const client = await getSupabaseClientAuthorized(req);

  const normalizedTitle = normalizeString(listing.listing_title);
  const normalizedItemNumber = normalizeString(listing.item_number);
  const priceNumber = Number(listing.price.replace(/[.,]/g, ""));

  if (!normalizedTitle) {
    console.warn(
      "[Deduplication] Empty listing title, skipping duplicate check",
    );
    return { isDuplicate: false };
  }
  if (normalizedItemNumber) {
    const { data: foundByItemNumber, error: itemNumberError } = await client
      .from("Listing")
      .select("listing_uuid, price, map_compliance_status, product_title")
      .eq("item_number", listing.item_number)
      .eq("marketplaceMarketplace_uuid", marketplace_uuid)
      .eq("brand_uuid", brand_uuid)
      .not("item_number", "is", null);

    if (!itemNumberError && foundByItemNumber && foundByItemNumber.length > 0) {
      for (const foundListing of foundByItemNumber) {
        const { data: foundSellerListing, error: sellerListingError } =
          await client
            .from("SellerListing")
            .select("seller_uuid")
            .eq("listing_uuid", foundListing.listing_uuid)
            .eq("seller_uuid", seller_uuid);

        if (
          !sellerListingError && foundSellerListing &&
          foundSellerListing.length > 0
        ) {
          console.log(
            `[Deduplication] Found duplicate by item_number: ${listing.item_number}, listing_uuid: ${foundListing.listing_uuid}`,
          );
          return {
            isDuplicate: true,
            listingUuid: foundListing.listing_uuid,
            price: foundListing.price,
            map_compliance_status: foundListing.map_compliance_status,
          };
        }
      }
    }
  }
  const { data: sellerListings, error: sellerListingError } = await client
    .from("SellerListing")
    .select(`
        listing_uuid,
        Listing!inner(
          listing_uuid,
          price,
          map_compliance_status,
          product_title,
          item_number,
          marketplaceMarketplace_uuid,
          brand_uuid
        )
      `)
    .eq("seller_uuid", seller_uuid)
    .eq("Listing.marketplaceMarketplace_uuid", marketplace_uuid)
    .eq("Listing.brand_uuid", brand_uuid);

  if (sellerListingError) {
    console.error(
      "[Deduplication] Error getting seller listings:",
      sellerListingError,
    );
    throw new Error("Failed to check duplicate seller listing");
  }

  if (sellerListings && sellerListings.length > 0) {
    for (const sellerListing of sellerListings) {
      const foundListing = sellerListing.Listing as any;
      if (!foundListing) continue;

      const foundTitleNormalized = normalizeString(foundListing.product_title);

      if (foundTitleNormalized === normalizedTitle) {
        console.log(
          `[Deduplication] Found duplicate by title: "${listing.listing_title}", listing_uuid: ${foundListing.listing_uuid}`,
        );
        return {
          isDuplicate: true,
          listingUuid: foundListing.listing_uuid,
          price_history: foundListing.price_history,
          price: foundListing.price,
          map_compliance_status: foundListing.map_compliance_status,
        };
      }

      if (normalizedItemNumber && foundListing.item_number) {
        const foundItemNumberNormalized = normalizeString(
          foundListing.item_number,
        );
        if (foundItemNumberNormalized === normalizedItemNumber) {
          console.log(
            `[Deduplication] Found duplicate by item_number match: "${listing.item_number}", listing_uuid: ${foundListing.listing_uuid}`,
          );
          return {
            isDuplicate: true,
            listingUuid: foundListing.listing_uuid,
            price_history: foundListing.price_history,
            price: foundListing.price,
            map_compliance_status: foundListing.map_compliance_status,
          };
        }
      }
    }
  }

  return {
    isDuplicate: false,
  };
}
