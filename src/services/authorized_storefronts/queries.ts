import { getSupabaseClientAuthorized } from "../../database/supabase-client";
import { type Request } from "express";
export const selectListingBuyBox = async (
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  listingUuids: string[],
  req: Request,
) => {
  const supabase = await getSupabaseClientAuthorized(req);

  const baseSellerListingQuery = `
    brand_uuid,
    seller_uuid,
    Listing!inner(
      brand_uuid,
      marketplaceMarketplace_uuid,
      listing_status,
      amazon_buy_box_won
    ),
    Seller!inner(
      AuthorizedStorefronts!inner(seller_uuid)
    )
  `;

  const commonFilters = (query: any) =>
    query
      .eq("brand_uuid", brandUuid)
      .eq("seller_uuid", sellerUuid)
      .eq("Listing.marketplaceMarketplace_uuid", marketplaceUuid)
      .eq("Listing.brand_uuid", brandUuid)
      .not("Listing.listing_status", "in", "(Rejected,Limbo)")
      .eq("Seller.AuthorizedStorefronts.account_uuid", brandUuid)
      .eq("Seller.AuthorizedStorefronts.marketplace_uuid", marketplaceUuid)
      .eq("Seller.AuthorizedStorefronts.seller_uuid", sellerUuid);

  // Buy Box Lost (No)
  const { count: buyBoxLostCount, error: buyBoxLostError } =
    await commonFilters(
      supabase
        .from("SellerListing")
        .select(baseSellerListingQuery, { count: "exact" })
        .eq("Listing.amazon_buy_box_won", "No")
        .in("Listing.listing_uuid", listingUuids),
    );

  if (buyBoxLostError) throw buyBoxLostError;

  // Buy Box Won (Yes)
  const { count: buyBoxWonCount, error: buyBoxWonError } = await commonFilters(
    supabase
      .from("SellerListing")
      .select(baseSellerListingQuery, { count: "exact" })
      .eq("Listing.amazon_buy_box_won", "Yes")
      .in("Listing.listing_uuid", listingUuids),
  );

  if (buyBoxWonError) throw buyBoxWonError;

  const { count: totalListings, error: totalListingsError } = await supabase
    .from("Listing")
    .select("*", { count: "exact" })
    .eq("brand_uuid", brandUuid)
    .not("listing_status", "in", "(Rejected,Limbo)")
    .in("listing_uuid", listingUuids);

  if (totalListingsError) throw totalListingsError;

  return {
    buyBoxWonCount,
    buyBoxLostCount,
    totalListings,
  };
};

export const getBuyBoxWonListings = async (brandId: string, req: Request) => {
  const supabase = await getSupabaseClientAuthorized(req);
  const { data: authorizedStorefronts, error: authorizedStorefrontsError } =
    await supabase.from("AuthorizedStorefronts")
      .select("*")
      .eq("account_uuid", brandId);
  if (authorizedStorefrontsError) {
    console.error(
      "Error fetching authorized storefronts:",
      authorizedStorefrontsError,
    );
    throw authorizedStorefrontsError;
  }
  let totalAuthorizedStorefronts = 0;
  for (const authorizedStorefront of authorizedStorefronts) {
    const { data, error, count: buyBoxWonCount } = await supabase.from(
      "Listing",
    )
      .select(
        `
                *, 
                SellerListing!inner(
                    seller_uuid,
                    listing_uuid,
                    Seller!inner(
                        seller_uuid,
                        AuthorizedStorefronts!inner(
                            seller_uuid
                        )
                    )
                )`,
        { count: "exact" },
      )
      .eq("brand_uuid", brandId)
      .eq("amazon_buy_box_won", "Yes")
      .not("listing_status", "in", "(Rejected,Limbo)")
      .eq("marketplaceMarketplace_uuid", authorizedStorefront.marketplace_uuid)
      .eq("SellerListing.Seller.AuthorizedStorefronts.account_uuid", brandId)
      .eq("SellerListing.seller_uuid", authorizedStorefront.seller_uuid);
    if (error) {
      console.error("Error fetching buy box won listings:", error);
      throw error;
    }
    const {
      count: listingByMarketplaceCount,
      error: listingByMarketplaceError,
    } = await supabase.from("Listing")
      .select(
        `
                *,
                SellerListing!inner(
                    listing_uuid,
                    seller_uuid
                )
                `,
        { count: "exact" },
      )
      .eq("brand_uuid", brandId)
      .not("listing_status", "in", "(Rejected,Limbo)")
      .eq("marketplaceMarketplace_uuid", authorizedStorefront.marketplace_uuid);
    if (listingByMarketplaceError) {
      console.error(
        "Error fetching buy box won listings by marketplace:",
        listingByMarketplaceError,
      );
      throw listingByMarketplaceError;
    }
    const buyBoxWon = buyBoxWonCount ?? 0;
    const totalListings = listingByMarketplaceCount ?? 0;
    if (totalListings > 0) {
      totalAuthorizedStorefronts += Number(
        (100 * (buyBoxWon / totalListings)).toFixed(2),
      );
    }
  }
  return totalAuthorizedStorefronts || 0.0;
};
