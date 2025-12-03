import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import { ListingType, MAPComplianceStatus } from "../../utils/constants.ts";
import { IListingResponse, IPriceHistory } from "./type.ts";
import { type Request } from "express";
const LISTING_TABLE = "Listing";

/**
 * Count total listings for a brand and marketplace
 * @param brandUuid The UUID of the brand
 * @param marketplaceUuid The UUID of the marketplace
 * @param req The request object
 * @returns The count of total listings (excluding Rejected and Limbo status)
 */
export const countTotalListingsForBrand = async (
  brandUuid: string,
  req: Request,
): Promise<number> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { count, error } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*", { count: "exact", head: true })
      .eq("brand_uuid", brandUuid)
      .not("listing_status", "in", "(Rejected,Limbo)");

    if (error) {
      console.error("Supabase error in countTotalListingsForBrand:", error);
      throw new Error(`Error counting total listings for brand: ${error}`);
    }

    return count || 0;
  } catch (error) {
    console.error("Caught error in countTotalListingsForBrand:", error);
    throw new Error(`Error counting total listings for brand: ${error}`);
  }
};

/**
 * Get a listing by its UUID
 * @param listingUuid The UUID of the listing
 * @param req The request object
 * @returns The listing if found, null otherwise
 */
export const getListingById = async (
  listingUuid: string,
  req: Request,
): Promise<IListingResponse | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*")
      .eq("listing_uuid", listingUuid)
      .maybeSingle();

    if (error) {
      console.error("Error fetching listing by UUID:", error);
      return null;
    }

    return data || null;
  } catch (error) {
    console.error("Error fetching listing by UUID:", error);
    return null;
  }
};

/**
 * Get a listing by its item ID
 * @param itemId The item ID to search for
 * @returns The listing if found, null otherwise
 */
export const getListingByItemId = async (
  itemId: string,
  req: Request,
): Promise<IListingResponse | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*")
      .eq("item_number", itemId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching listing by item ID:", error);
      return null;
    }

    return data || null;
  } catch (error) {
    console.error("Error fetching listing by item ID:", error);
    throw error;
  }
};

/**
 * Get a listing by its ASIN
 * @param asin The ASIN to search for
 * @returns The listing if found, null otherwise
 */
export const getListingByAsinAndBrandIdAndMarketplaceId = async (
  req: Request,
  asin: string,
  brandId: string,
  marketplaceId: string,
): Promise<IListingResponse | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*")
      .eq("asin", asin)
      .eq("brand_uuid", brandId)
      .eq("marketplaceMarketplace_uuid", marketplaceId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching listing by ASIN:", error);
      return null;
    }

    return data || null;
  } catch (error) {
    console.error("Error fetching listing by ASIN:", error);
    throw error;
  }
};

/**
 * Create a new listing
 * @param listing The listing to create
 * @returns The created listing
 */
export const createListing = async (
  listing: IListingResponse,
  req: Request,
): Promise<IListingResponse> => {
  try {
    // Only one Main listing per ASIN/Brand/Marketplace combination
    if (
      listing.listing_type === ListingType.Main &&
      listing.asin &&
      listing.brand_uuid &&
      listing.marketplaceMarketplace_uuid
    ) {
      const existingMainListing = await getMainListingByAsinBrandIdMarketplace(
        req,
        listing.asin,
        listing.brand_uuid,
        listing.marketplaceMarketplace_uuid,
      );

      if (existingMainListing) {
        const errorMessage =
          `Error: Cannot create duplicate Main listing. Main listing already exists for ASIN: ${listing.asin}, Brand: ${listing.brand_uuid}, Marketplace: ${listing.marketplaceMarketplace_uuid}.`;
        console.error(errorMessage);
        throw new Error(errorMessage);
      }
    }

    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .insert(listing)
      .select("*")
      .single();

    if (error) {
      console.error("Supabase error in createListing:", error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error("Error in createListing:", error);
    throw error;
  }
};

/**
 * Update a listing
 * @param listingUuid The UUID of the listing
 * @param listing The listing to update
 * @param req The request object
 * @returns The updated listing
 */
export const updateListing = async (
  listingUuid: string,
  listing: Partial<IListingResponse>,
  req: Request,
): Promise<IListingResponse> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .update({
        ...listing,
        last_checked: new Date(),
      })
      .eq("listing_uuid", listingUuid)
      .select("*")
      .single();

    if (error) {
      console.error("Supabase error in updateListing:", error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error("Error in updateListing:", error);
    throw error;
  }
};

/**
 * @param listingUuid
 * @param newPrice
 * @returns
 */
export const updateListingPrice = async (
  listingUuid: string,
  newPrice: IPriceHistory,
  req: Request,
): Promise<IListingResponse> => {
  try {
    // First fetch the current listing to get existing price history
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data: currentListing, error: fetchError } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*")
      .eq("listing_uuid", listingUuid)
      .single();

    if (fetchError) {
      console.error("Error fetching current listing:", fetchError);
      throw fetchError;
    }

    const newPriceHistory = [...currentListing?.price_history, newPrice];

    // Then update with the combined price history
    const { data: updatedListing, error: updateError } = await supabaseClient
      .from(LISTING_TABLE)
      .update({
        price_history: newPriceHistory,
        price: newPrice.price,
        last_checked: new Date(),
      })
      .eq("listing_uuid", listingUuid)
      .select("*")
      .single();

    if (updateError) {
      console.error("Error updating listing price history:", updateError);
      throw updateError;
    }

    return updatedListing;
  } catch (error) {
    console.error("Error in updateLisingAddPriceToHistory:", error);
    throw error;
  }
};

/**
 * Get a listing by its UUID
 * @param listingUuid The UUID of the listing
 * @param req The request object
 * @returns The listing if found, null otherwise
 */
export const getListingByUuid = async (
  listingUuid: string,
  req: Request,
): Promise<IListingResponse | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*")
      .eq("listing_uuid", listingUuid)
      .maybeSingle();

    if (error) {
      console.error("Error fetching listing by UUID:", error);
      return null;
    }

    return data || null;
  } catch (error) {
    console.error("Error fetching listing by UUID:", error);
    throw error;
  }
};

/**
 * Get the main listing by ASIN, brand ID, marketplace ID, and seller ID
 * @param req The request object
 * @param asin
 * @param brandId
 * @param marketplaceId
 * @param sellerId
 * @returns The main listing by the given criteria
 */
export const getMainListingByAsinBrandIdMarketplace = async (
  req: Request,
  asin: string,
  brandId: string,
  marketplaceId: string,
): Promise<IListingResponse | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*")
      .eq("asin", asin)
      .eq("brand_uuid", brandId)
      .eq("marketplaceMarketplace_uuid", marketplaceId)
      .eq("listing_type", ListingType.Main)
      .maybeSingle();

    if (error) {
      console.error(
        `Error fetching main listing by ASIN: ${asin}, brandId: ${brandId}, marketplaceId: ${marketplaceId}`,
        error,
      );
      return null;
    }

    return data || null;
  } catch (error) {
    console.error(
      `Error fetching main listing by ASIN: ${asin}, brandId: ${brandId}, marketplaceId: ${marketplaceId}`,
      error,
    );
    throw error;
  }
};

export const getOfferListingsByAsinBrandIdMarketplace = async (
  req: Request,
  asin: string,
  brandId: string,
  marketplaceId: string,
): Promise<IListingResponse[]> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(LISTING_TABLE)
      .select("*")
      .eq("asin", asin)
      .eq("brand_uuid", brandId)
      .eq("marketplaceMarketplace_uuid", marketplaceId)
      .eq("listing_type", ListingType.Offer);

    if (error) {
      console.error(
        `Error fetching offer listings by ASIN: ${asin}, brandId: ${brandId}, marketplaceId: ${marketplaceId}`,
        error,
      );
      return [];
    }

    return data || [];
  } catch (error) {
    console.error(
      `System Error: Error fetching offer listings by ASIN: ${asin}, brandId: ${brandId}, marketplaceId: ${marketplaceId}`,
      error,
    );
    throw error;
  }
};

/**
 * Calculate the MAP compliance status using converted MAP price
 * @param price The listing price
 * @param map_price_converted The MAP price converted to listing currency
 * @returns The MAP compliance status
 */
export const calculateMapComplianceStatus = (
  price: number | null,
  map_price_converted: number | null,
): string => {
  // Return NA if either price is missing or invalid
  if (!price || !map_price_converted || map_price_converted <= 0) {
    return MAPComplianceStatus.NA;
  }

  // Compare listing price with converted MAP price
  if (price >= map_price_converted) {
    return MAPComplianceStatus.Compliant;
  } else {
    return MAPComplianceStatus.Violating;
  }
};
