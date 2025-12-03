import { IListingResponse } from "../utils/type.ts";
import { buildSingleListingBody } from "../utils/helpers.ts";
import { OxylabsProvider } from "../../providers/oxylabs/oxylabs-provider.ts";
import { listingSchema } from "../utils/validations.ts";
import { type Request } from "express";
export const buildSingleListing = async (
  req: Request,
  marketplaceId: string,
  brandId: string,
  listingUrl: string,
): Promise<IListingResponse | null> => {
  const oxylabsProvider = new OxylabsProvider();
  try {
    const listingBody = await buildSingleListingBody(listingUrl);
    const listing = await oxylabsProvider.fetchSingleContent<IListingResponse>(
      listingBody,
    );
    if (!listing) {
      console.warn("Listing not found for URL:", listingUrl);
      return null;
    }
    let brand = null, sku = null;
    if (listing.data_from_json?.[0]) {
      const parsedJson = JSON.parse(listing.data_from_json[0]);
      brand = parsedJson.brand ?? null;
      sku = parsedJson.sku ?? null;
    }
    if (listing.sellerId === "" && listing.officialStoreId === "") {
      throw new Error("Seller ID not found");
    }

    const parsedResult = {
      listingTitle: listing?.listingTitle ? listing?.listingTitle[0] : "",
      price: listing?.price[0].replace(/[.,]/g, ""),
      currency: listing?.currency[0],
      brand: brand || "",
      listingUrl,
      allImages: listing?.allImages,
      itemId: sku || "",
      sellerName: listing?.sellerName ? listing?.sellerName[0] : "",
      sellerPhotoUrl: listing?.sellerPhotoUrl ? listing?.sellerPhotoUrl : "",
      sellerUrl: listing?.sellerUrl ? listing?.sellerUrl[0] : "",
      marketplaceId,
      brandId,
      unitsAvailable: Number(listing?.unitsAvailable) || 1,
      sellerId: listing.sellerId || listing.officialStoreId,
    } as IListingResponse;
    return parsedResult;
  } catch (error) {
    console.error("Error in buildSingleListing:", error);
    return null;
  }
};
