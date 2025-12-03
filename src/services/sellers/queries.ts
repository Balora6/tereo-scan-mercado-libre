import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import {
  ISellerBrandData,
  ISellerData,
  ISellerIdentifiable,
  ISellerListingData,
  ISellerMarketplaceData,
  ISellerProductData,
} from "./type.ts";
import { type Request } from "express";

const SELLER_TABLE = "Seller";
const SELLER_BRAND_TABLE = "SellerBrand";
const SELLER_PRODUCT_TABLE = "SellerProduct";
const SELLER_MARKETPLACE_TABLE = "SellerMarketplace";
const SELLER_LISTING_TABLE = "SellerListing";

/**
 * Get a seller by their ID
 * @param sellerId The ID of the seller to get
 * @returns The seller_id and seller_uuid if found, otherwise null
 */
export async function getSellerById(sellerId: string, req: Request) {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_TABLE)
      .select("*")
      .eq("seller_id", sellerId)
      .maybeSingle();

    if (error) {
      console.error("Supabase error in getSellerById:", error);
      return null;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in getSellerById:", error);
    return null;
  }
}

/**
 * Create a new seller
 * @param seller The seller to create
 * @returns The seller_id and seller_uuid of the created seller
 */
export const createSeller = async (
  seller: Omit<ISellerData, "seller_uuid">,
  req: Request,
): Promise<ISellerIdentifiable | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_TABLE)
      .upsert(seller, {
        onConflict: "seller_id",
        ignoreDuplicates: true,
      })
      .eq("seller_id", seller.seller_id)
      .select("seller_id, seller_uuid")
      .single();

    if (error) {
      console.error(
        "Supabase error in createSeller:",
        JSON.stringify(error, null, 2),
      );
      return null;
    }
    return data || null;
  } catch (error) {
    console.error("Caught error in createSeller:", error);
    throw error;
  }
};
/**
 * Get a seller by seller name
 * @param sellerName The name of the seller to get
 * @returns The seller if found, null otherwise
 */
export const getSellerBySellerName = async (
  sellerName: string,
  req: Request,
): Promise<ISellerData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_TABLE)
      .select("*")
      .eq("seller_name", sellerName)
      .maybeSingle();

    if (error) {
      console.error("Supabase error in getSellerBySellerName:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in getSellerBySellerName:", error);
    throw error;
  }
};

/**
 * Get a seller brand by seller ID and brand ID
 * @param sellerId The ID of the seller
 * @param brandId The ID of the brand
 * @returns The seller brand if found, null otherwise
 */
export const getSellerBrand = async (
  sellerId: string,
  brandId: string,
  marketplaceUuid: string,
  req: Request,
): Promise<ISellerBrandData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_BRAND_TABLE)
      .select("*")
      .eq("seller_uuid", sellerId)
      .eq("brand_uuid", brandId)
      .eq("marketplace_uuid", marketplaceUuid)
      .maybeSingle();

    if (error) {
      console.error("Supabase error in getSellerBrand:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in getSellerBrand:", error);
    throw error;
  }
};

/**
 * Create a new seller brand
 * @param sellerUuid The UUID of the seller
 * @param brandUuid The UUID of the brand
 * @returns The seller brand created
 */
export const createSellerBrand = async (
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  req: Request,
): Promise<ISellerBrandData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_BRAND_TABLE)
      .upsert(
        {
          seller_uuid: sellerUuid,
          brand_uuid: brandUuid,
          marketplace_uuid: marketplaceUuid,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          onConflict: "seller_uuid,brand_uuid,marketplace_uuid",
          ignoreDuplicates: false,
        },
      )
      .eq("seller_uuid", sellerUuid)
      .eq("brand_uuid", brandUuid)
      .eq("marketplace_uuid", marketplaceUuid)
      .select("*")
      .single();

    if (error) {
      console.error("Supabase error in createSellerBrand:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in createSellerBrand:", error);
    throw error;
  }
};

/**
 * Update a seller brand
 * @param sellerUuid The UUID of the seller
 * @param brandUuid The UUID of the brand
 * @param marketplaceUuid The UUID of the marketplace
 * @param seller The seller to update
 * @returns The updated seller if found, null otherwise
 */
export const updateSellerBrand = async (
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  seller: Partial<ISellerBrandData>,
  req: Request,
): Promise<ISellerBrandData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_BRAND_TABLE)
      .update({
        ...seller,
        updated_at: new Date(),
      })
      .eq("seller_uuid", sellerUuid)
      .eq("brand_uuid", brandUuid)
      .eq("marketplace_uuid", marketplaceUuid)
      .select("*")
      .single();

    if (error) {
      console.error("Supabase error in updateSellerBrand:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in updateSellerBrand:", error);
    throw error;
  }
};

/**
 * Get a seller product by seller ID and product ID
 * @param sellerId The ID of the seller
 * @param productId The ID of the product
 * @returns The seller product if found, null otherwise
 */
export const getSellerProduct = async (
  sellerId: string,
  productId: string,
  req: Request,
): Promise<ISellerProductData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_PRODUCT_TABLE)
      .select("*")
      .eq("seller_uuid", sellerId)
      .eq("product_uuid", productId)
      .maybeSingle();

    if (error) {
      console.error("Supabase error in getSellerProduct:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in getSellerProduct:", error);
    throw error;
  }
};

/**
 * Create a new seller product
 * @param sellerUuid The UUID of the seller
 * @param productUuid The UUID of the product
 * @returns The seller product created
 */
export const createSellerProduct = async (
  sellerUuid: string,
  productUuid: string,
  req: Request,
): Promise<ISellerProductData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_PRODUCT_TABLE)
      .upsert(
        {
          seller_uuid: sellerUuid,
          product_uuid: productUuid,
          authorization_status: "New", // TODO: do not hardcode this
          first_detected: new Date(),
          last_updated: new Date(),
        },
        {
          onConflict: "seller_uuid,product_uuid",
          ignoreDuplicates: false,
        },
      )
      .eq("seller_uuid", sellerUuid)
      .eq("product_uuid", productUuid)
      .select("*")
      .single();

    if (error) {
      console.error(
        "Supabase error in createSellerProduct:",
        JSON.stringify(error, null, 2),
      );
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in createSellerProduct:", error);
    throw error;
  }
};

/**
 * Get a seller marketplace by seller UUID and marketplace UUID
 * @param sellerUuid The UUID of the seller
 * @param marketplaceUuid The UUID of the marketplace
 * @returns The seller marketplace if found, null otherwise
 */
export const getSellerMarketplace = async (
  sellerUuid: string,
  marketplaceUuid: string,
  brandUuid: string,
  req: Request,
): Promise<ISellerMarketplaceData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_MARKETPLACE_TABLE)
      .select("*")
      .eq("seller_uuid", sellerUuid)
      .eq("marketplace_uuid", marketplaceUuid)
      .eq("brand_uuid", brandUuid)
      .maybeSingle();

    if (error) {
      console.error("Supabase error when fetching seller marketplace:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in getSellerMarketplace:", error);
    throw error;
  }
};

/**
 * Create a new seller marketplace
 * @param sellerUuid The UUID of the seller
 * @param marketplaceUuid The UUID of the marketplace
 * @param sellerId The ID of the seller (optional)
 * @returns The seller marketplace created
 */
export const createSellerMarketplace = async (
  sellerUuid: string,
  marketplaceUuid: string,
  sellerId: string | null,
  brandUuid: string | null,
  req: Request,
): Promise<ISellerMarketplaceData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_MARKETPLACE_TABLE)
      .upsert(
        {
          seller_uuid: sellerUuid,
          marketplace_uuid: marketplaceUuid,
          seller_identifier: sellerId || null,
          last_updated: new Date(),
          brand_uuid: brandUuid || null,
        },
        {
          onConflict: "seller_uuid,marketplace_uuid,brand_uuid",
          ignoreDuplicates: false,
        },
      )
      .eq("seller_uuid", sellerUuid)
      .eq("marketplace_uuid", marketplaceUuid)
      .select("*")
      .single();

    if (error) {
      console.error("Supabase error in createSellerMarketplace:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in createSellerMarketplace:", error);
    throw error;
  }
};

/**
 * Count unique sellers for a brand and marketplace
 * @param brandUuid The UUID of the brand
 * @param marketplaceUuid The UUID of the marketplace
 * @param req The request object
 * @returns The count of unique sellers
 */
export const countUniqueSellersForBrand = async (
  brandUuid: string,
  req: Request,
): Promise<number> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { count, error } = await supabaseClient
      .from(SELLER_BRAND_TABLE)
      .select("*", { count: "exact", head: true })
      .eq("brand_uuid", brandUuid);

    if (error) {
      console.error("Supabase error in countUniqueSellersForBrand:", error);
      throw new Error(`Error counting unique sellers for brand: ${error}`);
    }

    return count || 0;
  } catch (error) {
    console.error("Caught error in countUniqueSellersForBrand:", error);
    throw new Error(`Error counting unique sellers for brand: ${error}`);
  }
};

/**
 * Get a seller listing by seller UUID and listing UUID
 * @param sellerUuid The UUID of the seller
 * @param listingUuid The UUID of the listing
 * @returns The seller listing if found, null otherwise
 */
export const getSellerListing = async (
  sellerUuid: string,
  listingUuid: string,
  brandUuid: string,
  req: Request,
): Promise<ISellerListingData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_LISTING_TABLE)
      .select("*")
      .eq("seller_uuid", sellerUuid)
      .eq("listing_uuid", listingUuid)
      .eq("brand_uuid", brandUuid)
      .maybeSingle();

    if (error) {
      console.error("Supabase error in getSellerListing:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in getSellerListing:", error);
    throw error;
  }
};

/**
 * Create a new seller listing
 * @param sellerUuid The UUID of the seller
 * @param listingUuid The UUID of the listing
 * @returns The seller listing created
 */
export const createSellerListing = async (
  sellerUuid: string,
  listingUuid: string,
  brandUuid: string,
  req: Request,
): Promise<ISellerListingData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_LISTING_TABLE)
      .upsert(
        {
          seller_uuid: sellerUuid,
          listing_uuid: listingUuid,
          brand_uuid: brandUuid,
          updated_at: new Date(),
        },
        {
          onConflict: "seller_uuid,listing_uuid,brand_uuid",
          ignoreDuplicates: false,
        },
      )
      .eq("seller_uuid", sellerUuid)
      .eq("listing_uuid", listingUuid)
      .select("*")
      .single();

    if (error) {
      console.error("Supabase error in createSellerListing:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in createSellerListing:", error);
    throw error;
  }
};

/**
 * Get a seller listing by listing UUID
 * @param req The request object
 * @param listingUuid The UUID of the listing
 * @returns The seller listing if found, null otherwise
 */
export const getSellerListingByListingId = async (
  req: Request,
  listingUuid: string,
): Promise<ISellerListingData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_LISTING_TABLE)
      .select("*")
      .eq("listing_uuid", listingUuid)
      .maybeSingle();

    if (error) {
      console.error("Supabase error in getSellerListingByListingId:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in getSellerListingByListingId:", error);
    throw error;
  }
};

/**
 * Update the seller in the seller listing
 * @param sellerUuid The UUID of the seller
 * @param listingUuid The UUID of the listing
 * @param brandUuid The UUID of the brand
 * @returns The updated seller listing if found, null otherwise
 */
export const updateSellerInSellerListing = async (
  req: Request,
  sellerUuid: string,
  listingUuid: string,
  brandUuid: string,
): Promise<ISellerListingData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(SELLER_LISTING_TABLE)
      .update({
        seller_uuid: sellerUuid,
        updated_at: new Date(),
      })
      .eq("listing_uuid", listingUuid)
      .eq("brand_uuid", brandUuid)
      .single();

    if (error) {
      console.error("Supabase error in updateSellerInSellerListing:", error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error("Caught error in updateSellerInSellerListing:", error);
    throw error;
  }
};
