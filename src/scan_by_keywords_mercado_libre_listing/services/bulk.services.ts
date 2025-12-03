import { type Request } from "express"; 
import {IKeywordListing, IListingResponse} from "../utils/type"
import {OxylabsProvider} from "../../providers/oxylabs/oxylabs-provider"
import {CurrencyProvider} from "../../providers/currency/currency-provider"
import { updateScanActivity } from "../../services/scans/scan.service";
import {getMarketplaceById} from '../../services/marketplace/queries'
import { getProductByItemIdAndBrandId } from "../../services/products/queries.ts";
import {
  ListingHistoryActionType,
  ScanStatus,
} from "../../utils/constants.ts";
import {
    countUniqueSellersForBrand,
    createSellerBrand,
    createSeller,
    getSellerBySellerName,
    getSellerBrand,
    createSellerListing,
    updateSellerBrand
} from "../../services/sellers/queries.ts"
import {
    createSellerDetectedHistory
} from "../../services/sellers/history.service.ts"
import { buildListingLinksBody, buildTotalPagesBody} from "../utils/helpers.ts";
import { buildSingleListing } from "./operations.service.ts";
import { chunkArray } from "../../utils/chunkArray.ts";
import {
  calculateMapComplianceStatus,
  countTotalListingsForBrand,
  createListing,
  updateListing,
} from "../../services/listings/queries.ts";
import { createListingHistoryMapStatus } from "../../services/listing_history/listing.history.mapstatus.service.ts";
import { isDuplicateListing } from "../../services/listings/deduplication.service.ts";
import { createListingHistory } from "../../services/listing_history/listing.history.service.ts";

const CONCURRENT_PAGES = 5;
const CONCURRENT_LISTINGS = 10;


export async function buildMultipleKeywordsBody(
  req: Request,
  listings: IKeywordListing,
  scanActivityId: string,
): Promise<any[]> {
      console.log(
    `[Bulk Service] Starting scan for brandId: ${listings.brandId}, marketplaceId: ${listings.marketplaceId}`,
  );

  const oxylabsProvider = new OxylabsProvider();
  const currencyProvider = CurrencyProvider.getInstance();

  const allResults: any[] = [];
  const marketplace = await getMarketplaceById(listings.marketplaceId, req);
  const currencySymbol = await currencyProvider.getCurrencySymbol(marketplace?.currency || "") || "$";

  try{
      for (const brandName of listings?.brandNames || []) {
      console.log(`[Bulk Service] Processing brand: ${brandName}`);
      if (listings.keywords.length === 0) {
        const search = `${brandName}`;
        const results = await processKeyword(
          req,
          search,
          listings.marketplaceId,
          listings.marketplace_url,
          listings.brandId,
          currencySymbol,
          oxylabsProvider,
          currencyProvider,
        );
        allResults.push(...results);
      } else {
        for (const keyword of listings.keywords) {
          const search = `${brandName} ${keyword}`;
          const results = await processKeyword(
            req,
            search,
            listings.marketplaceId,
            listings.marketplace_url,
            listings.brandId,
            currencySymbol,
            oxylabsProvider,
            currencyProvider,
          );
          allResults.push(...results);
        }
      }
    }
    const validResults = allResults.filter((r) =>
      r.scannedListingsCountForSellers
    );

    const groupedBySeller = Object.values(
      validResults
        .flatMap((r) => r.scannedListingsCountForSellers)
        .reduce((acc, item) => {
          const key = item.sellerUuid;

          if (!acc[key]) {
            acc[key] = {
              sellerUuid: item.sellerUuid,
              marketplaceUuid: item.marketplaceUuid,
              brandUuid: item.brandUuid,
              listingUuids: [...item.listingUuids],
              totalListing: item.created,
            };
          } else {
            acc[key].listingUuids.push(...item.listingUuids);
            acc[key].listingUuids = Array.from(new Set(acc[key].listingUuids));
            acc[key].totalListing += item.created;
          }

          return acc;
        }, {} as Record<
          string,
          {
            sellerUuid: string;
            marketplaceUuid: string;
            brandUuid: string;
            listingUuids: string[];
            totalListing: number;
          }
        >),
    );

    for (const seller of groupedBySeller) {
      const sellerData = seller as {
        sellerUuid: string;
        marketplaceUuid: string;
        brandUuid: string;
        totalListing: number;
        listingUuids: string[];
      };

      try {
        await createSellerDetectedHistory(
          sellerData.sellerUuid || "",
          sellerData.brandUuid || "",
          sellerData.marketplaceUuid || "",
          sellerData.listingUuids.length || 0,
          sellerData.listingUuids || [],
          req,
        );
      } catch (error) {
        console.error(
          `[Offers Service] Failed to create seller history for seller ${sellerData.sellerUuid}:`,
          error,
        );
      }
    }

    const totalSellers = await countUniqueSellersForBrand(
      listings.brandId,
      req,
    );
    const totalListings = await countTotalListingsForBrand(
      listings.brandId,
      req,
    );

    const totalCreatedListings = allResults.reduce(
      (acc, r) => acc + (r.createdListings || 0),
      0,
    );
    const totalUpdatedListings = allResults.reduce(
      (acc, r) => acc + (r.updatedListings || 0),
      0,
    );
    const totalCreatedSellers = allResults.reduce(
      (acc, r) => acc + (r.createdSellers || 0),
      0,
    );

    console.log(
      `[Bulk Service] Scan completed. Created: ${totalCreatedListings}, Updated: ${totalUpdatedListings}, New sellers: ${totalCreatedSellers}, Total listings: ${totalListings}, Total sellers: ${totalSellers}`,
    );

    await updateScanActivity(req, scanActivityId, {
      status: ScanStatus.COMPLETED,
      marketplace_id: listings.marketplaceId,
      updated_at: new Date(),
      found_listings: totalCreatedListings,
      found_sellers: totalCreatedSellers,
      total_listings: totalListings,
      total_sellers: totalSellers,
      completed_at: new Date(),
    });
    return allResults;
  }catch(error){
    console.error("[Bulk Service] Error in buildMultipleKeywordsBody:", error);

    const errorMessage = error instanceof Error
        ? error.message
        : String(error);

    await updateScanActivity(req, scanActivityId, {
        status: ScanStatus.FAILED,
        marketplace_id: listings.marketplaceId,
        updated_at: new Date(),
        error_message: `Scan failed: ${errorMessage}`,
        completed_at: new Date(),
        found_listings: allResults.reduce(
            (acc, r) => acc + (r.createdListings || 0),
            0,
        ),
        found_sellers: allResults.reduce(
            (acc, r) => acc + (r.createdSellers || 0),
            0,
        ),
    });
    return allResults;
  }
}


async function processKeyword(
  req: Request,
  keyword: string,
  marketplaceId: string,
  marketplace_url: string,
  brandId: string,
  currencySymbol: string,
  oxylabsProvider: OxylabsProvider,
  currencyProvider: CurrencyProvider,
): Promise<IListingResponse[]> {
  try {
    const totalPagesBody = await buildTotalPagesBody(marketplace_url, keyword);
    const listingsPerPage = 50;
    const totalPages = await oxylabsProvider.fetchTotalResults(totalPagesBody);
    const totalPagesCount = Math.ceil(
      Number(totalPages.totalResults) / listingsPerPage,
    );

    console.log(
      `Processing keyword "${keyword}" with ${totalPagesCount} pages`,
    );

    const pageNumbers = Array.from(
      { length: totalPagesCount },
      (_, i) => i + 0,
    );
    const pageChunks = chunkArray(pageNumbers, CONCURRENT_PAGES);
    const allResults: any[] = [];

    console.log(
      `[Bulk Service] Processing ${totalPagesCount} pages in ${pageChunks.length} chunks for keyword "${keyword}"`,
    );

    for (let chunkIndex = 0; chunkIndex < pageChunks.length; chunkIndex++) {
      const pageChunk = pageChunks[chunkIndex];
      console.log(
        `[Bulk Service] Processing chunk ${
          chunkIndex + 1
        }/${pageChunks.length} (pages ${pageChunk[0]}-${
          pageChunk[pageChunk.length - 1]
        }) for keyword "${keyword}"`,
      );

      const pagePromises = pageChunk.map((pageNumber) =>
        processPage(
          req,
          keyword,
          pageNumber,
          marketplaceId,
          marketplace_url,
          brandId,
          currencySymbol,
          oxylabsProvider,
          currencyProvider,
        )
      );
      const chunkResults = await Promise.all(pagePromises);
      allResults.push(...chunkResults);
    }

    const totalCreated = allResults.reduce(
      (acc, r) => acc + (r.createdListings || 0),
      0,
    );
    const totalUpdated = allResults.reduce(
      (acc, r) => acc + (r.updatedListings || 0),
      0,
    );
    console.log(
      `[Bulk Service] Completed keyword "${keyword}": Created ${totalCreated}, Updated ${totalUpdated}`,
    );

    return allResults;
  } catch (error) {
    console.error(`Error processing keyword "${keyword}":`, error);
    throw error;
  }
}


const foundOrCreateSeller = async (
  seller_name: string,
  profile_photo_url: string,
  seller_url: string,
  seller_id: string,
  marketplace_uuid: string,
  brand_uuid: string,
  req: Request,
): Promise<
  { seller_uuid: string; seller_status: string; is_new_seller: boolean }
> => {
  const foundSeller = await getSellerBySellerName(seller_name, req);
  if (foundSeller) {
    const foundSellerBrand = await getSellerBrand(
      foundSeller?.seller_uuid || "",
      brand_uuid,
      marketplace_uuid,
      req,
    );
    if (foundSellerBrand) {
      return {
        seller_uuid: foundSeller?.seller_uuid || "",
        seller_status: foundSellerBrand?.seller_status || "",
        is_new_seller: false,
      };
    } else {
      const newSellerBrand = await createSellerBrand(
        foundSeller?.seller_uuid || "",
        brand_uuid,
        marketplace_uuid,
        req,
      );
      return {
        seller_uuid: newSellerBrand?.seller_uuid || "",
        seller_status: newSellerBrand?.seller_status || "",
        is_new_seller: true,
      };
    }
  } else {
    const newSeller = await createSeller({
      seller_id: seller_id,
      seller_name: seller_name,
      profile_photo_url: profile_photo_url || null,
      seller_profile_url: seller_url || null,
      total_reviews: 0,
      contact_methods: [],
      seller_rating: 0,
      map_compliance_status: "Compliant",
      last_updated: new Date(),
    }, req);
    const newSellerBrand = await createSellerBrand(
      newSeller?.seller_uuid || "",
      brand_uuid,
      marketplace_uuid,
      req,
    );
    return {
      seller_uuid: newSellerBrand?.seller_uuid || "",
      seller_status: newSellerBrand?.seller_status || "",
      is_new_seller: true,
    };
  }
};

async function processPage(
  req: Request,
  keyword: string,
  pageNumber: number,
  marketplaceId: string,
  marketplace_url: string,
  brandId: string,
  currencySymbol: string,
  oxylabsProvider: OxylabsProvider,
  currencyProvider: CurrencyProvider,
): Promise<any> {
  try {
    const scannedListingsCountForSellers: {
      sellerUuid: string;
      marketplaceUuid: string;
      brandUuid: string;
      listingUuids: string[];
      created: number;
    }[] = [];
    let mainListingsCreated = 0;
    let mainListingsUpdated = 0;
    let createdSellers = 0;

    const url = pageNumber === 0
      ? `${marketplace_url}/${keyword}`
      : `${marketplace_url}/${keyword}_Desde_${
        pageNumber * 50 + 1
      }_NoIndex_True`;
    const listingLinksBody = await buildListingLinksBody(url);
    const listingLinks = await oxylabsProvider.fetchAllContent(
      listingLinksBody,
    );

    console.log(
      `[Bulk Service] Page ${pageNumber} for keyword "${keyword}": found ${listingLinks.links.length} listings`,
    );

    const linkChunks = chunkArray(listingLinks.links, CONCURRENT_LISTINGS);
    const allPageResults: IListingResponse[] = [];
    for (const linkChunk of linkChunks) {
      const linkChunks = chunkArray(listingLinks.links, CONCURRENT_LISTINGS);
      for (const linkChunk of linkChunks) {
        const listingPromises = linkChunk.map((link) =>
          buildSingleListing(req, marketplaceId, brandId, link)
        );

        const chunkResults = await Promise.allSettled(listingPromises);
        for (const result of chunkResults) {
          if (result.status === "fulfilled" && result.value) {
            const listing = result.value;
            try {
              const foundProduct = await getProductByItemIdAndBrandId(
                listing.itemId,
                brandId,
                req,
              );
              const foundMarketplace = await getMarketplaceById(marketplaceId, req);
              let mapComplianceStatus = "NA";
              let mapPriceConverted: number | null = null;
              let mapConversionRate: number | null = null;
              if (foundProduct && foundProduct.map_price && foundProduct.currency) {
                const conversionResult = await currencyProvider.convertCurrency({
                  from: foundProduct.currency,
                  to: foundMarketplace?.currency || "",
                  amount: foundProduct.map_price,
                });
                mapPriceConverted = conversionResult.convertedAmount;
                mapConversionRate = conversionResult.rate;

                console.log(
                  `[Bulk Service] Converted MAP price: ${foundProduct.map_price} ${foundProduct.currency} to ${mapPriceConverted} ${listing.currency || ""}`,
                );
              }
              if (foundProduct) {
                mapComplianceStatus = calculateMapComplianceStatus(
                  Number(listing?.price),
                  mapPriceConverted|| 0,
                );
              }
              const { seller_uuid, seller_status, is_new_seller } =
                await foundOrCreateSeller(
                  listing.sellerName,
                  listing.sellerPhotoUrl,
                  listing.sellerUrl,
                  listing.sellerId,
                  marketplaceId,
                  brandId,
                  req,
                );
              if (is_new_seller) {
                createdSellers++;
              }
              const { isDuplicate, listingUuid, price, price_history, map_compliance_status } =
                await isDuplicateListing(
                  req,
                  {
                    listing_title: listing.listingTitle,
                    item_number: listing.itemId,
                    price: listing.price,
                  },
                  seller_uuid,
                  marketplaceId,
                  brandId,
                );
              if (isDuplicate) {
                if (map_compliance_status !== mapComplianceStatus) {
                  await createListingHistoryMapStatus(req, {
                    listing_uuid: [listingUuid!],
                    action_type: ListingHistoryActionType.MAPStatusChanged,
                    current_value: mapComplianceStatus || "",
                    changed_by: "bot@tereo.ai",
                    brand_uuid: brandId,
                    old_data: map_compliance_status || "",
                    additional_details: {
                      previous_price: price,
                      price: listing.price,
                    },
                  });
                }

                updateListing(
                  listingUuid!,
                  {
                    map_compliance_status: mapComplianceStatus,
                    price: Number(listing.price),
                    maximum_order_quantity: listing.unitsAvailable,
                    map_price_converted: mapPriceConverted || 0,
                    price_history: [...(price_history || []), {
                      date: new Date().toISOString(),
                      price: Number(listing.price),
                      currency: foundMarketplace?.currency || "USD",
                    }]
                  },
                  req,
                );

                mainListingsUpdated++;

                scannedListingsCountForSellers.push({
                  sellerUuid: seller_uuid,
                  marketplaceUuid: marketplaceId,
                  brandUuid: brandId,
                  listingUuids: [
                    ...(scannedListingsCountForSellers.find((l) =>
                      l.sellerUuid === seller_uuid
                    )?.listingUuids || []),
                    listingUuid || "",
                  ],
                  created: 1,
                });
                await createListingHistory(req, {
                  listing_uuid: [listingUuid!],
                  action_type: ListingHistoryActionType.ScannedDetected,
                  current_value: "-",
                  changed_by: "bot@tereo.ai",
                  brand_uuid: brandId,
                  additional_details: {
                    detected_price: listing.price,
                    units_available: listing.unitsAvailable,
                  },
                });
                break;
              }
              updateSellerBrand(
                seller_uuid,
                brandId,
                marketplaceId,
                {
                  seller_profile_url: listing.sellerUrl || null,
                  seller_status: "New",
                },
                req,
              );

              const listingStatus =
                (seller_status === "Rejected" || seller_status === "Limbo")
                  ? "New"
                  : seller_status === "Notified"
                  ? "Verifying"
                  : seller_status;

              const listingData: any = {
                item_number: listing.itemId || null,
                product_title: listing.listingTitle,
                product_image_urls: listing.allImages,
                listing_url: listing.listingUrl,
                sku: listing.itemId || "",
                price: listing.price,
                brand_name: "",
                symbol: currencySymbol || "$",
                brand_uuid: brandId,
                currency: listing.currency || "USD",
                variation_attributes: [],
                units_available: listing.unitsAvailable,
                units_sold: null,
                map_compliance_status: mapComplianceStatus,
                amazon_buy_box_won: "No",
                marketplaceMarketplace_uuid: marketplaceId,
                parent_asin: "",
                listing_status: listingStatus,
                maximum_order_quantity: listing.unitsAvailable,
                date_first_detected: new Date(),
                last_checked: new Date(),
                price_history: [{
                  date: new Date().toISOString(),
                  price: listing.price,
                  currency: foundMarketplace?.currency || "USD",
                }]
              };
              if (foundProduct?.product_uuid) {
                listingData.product_uuid = foundProduct.product_uuid;
                listingData.map_price_converted = mapPriceConverted || 0;
              }
              const createdListing = await createListing(listingData, req);
              mainListingsCreated++;

              await createSellerListing(
                seller_uuid,
                createdListing?.listing_uuid || "",
                brandId,
                req,
              );
              await createListingHistory(req, {
                listing_uuid: [createdListing?.listing_uuid || ""],
                action_type: ListingHistoryActionType.FirstDetected,
                current_value: "-",
                changed_by: "bot@tereo.ai",
                brand_uuid: brandId,
                additional_details: {
                  detected_price: listingData.price,
                  units_available: listingData.maximum_order_quantity,
                },
              }),
                await createListingHistoryMapStatus(req, {
                  listing_uuid: [createdListing?.listing_uuid || ""],
                  action_type: ListingHistoryActionType.MAPStatusChanged,
                  current_value: mapComplianceStatus || "",
                  changed_by: "bot@tereo.ai",
                  brand_uuid: brandId,
                  old_data: "",
                });

              allPageResults.push(listing);

              scannedListingsCountForSellers.push({
                sellerUuid: seller_uuid,
                marketplaceUuid: marketplaceId,
                brandUuid: brandId,
                listingUuids: [
                  ...(scannedListingsCountForSellers.find((l) =>
                    l.sellerUuid === seller_uuid
                  )?.listingUuids || []),
                  createdListing?.listing_uuid || "",
                ],
                created: 1,
              });
            } catch (dbError) {
              console.error("DB insert error:", dbError);
            }
          } else if (result.status === "rejected") {
            console.error("Error in buildSingleListing:", result.reason);
          }
        }
      }

      const pageResult = {
        createdListings: mainListingsCreated,
        updatedListings: mainListingsUpdated,
        createdSellers: createdSellers,
        scannedListingsCountForSellers: scannedListingsCountForSellers,
      };

      console.log(
        `[Bulk Service] Page ${pageNumber} completed for keyword "${keyword}": Created ${mainListingsCreated}, Updated ${mainListingsUpdated}, New sellers ${createdSellers}`,
      );

      return pageResult;
    }

    return allPageResults;
  } catch (error) {
    console.error(
      `Error processing page ${pageNumber} for keyword "${keyword}":`,
      error,
    );
    return [];
  }
}

