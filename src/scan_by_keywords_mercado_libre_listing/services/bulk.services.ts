import { type Request } from "express"; 
import {IKeywordListing, IListingResponse} from "../utils/type"
import {OxylabsProvider} from "../../providers/oxylabs/oxylabs-provider"
import {CurrencyProvider} from "../../providers/currency/currency-provider"
import { buildListingLinksBody, buildTotalPagesBody} from "../utils/helpers.ts";
import { buildSingleListing } from "./operations.service.ts";
import { chunkArray } from "../../utils/chunkArray.ts";


const CONCURRENT_PAGES = 5;
const CONCURRENT_LISTINGS = 10;


export async function buildMultipleKeywordsBody(
  req: Request,
  listings: IKeywordListing,
): Promise<any[]> {
      console.log(
    `[Bulk Service] Starting scan for brandId: ${listings.brandId}, marketplaceId: ${listings.marketplaceId}`,
  );

  const oxylabsProvider = new OxylabsProvider();
  const currencyProvider = CurrencyProvider.getInstance();

  const allResults: any[] = [];

  const marketplace: any = null;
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

    }

    return allResults;
  }catch(error){
    console.error("[Bulk Service] Error in buildMultipleKeywordsBody:", error);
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

    return allResults;
  } catch (error) {
    console.error(`Error processing keyword "${keyword}":`, error);
    throw error;
  }
}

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

    const allPageResults: IListingResponse[] = [];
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
              allPageResults.push(listing);
            } catch (dbError) {
              console.error("DB insert error:", dbError);
            }
          } else if (result.status === "rejected") {
            console.error("Error in buildSingleListing:", result.reason);
          }
        }
      }

      console.log(
        `[Bulk Service] Page ${pageNumber} completed for keyword "${keyword}": Created ${mainListingsCreated}, Updated ${mainListingsUpdated}, New sellers ${createdSellers}`,
      );
    return allPageResults;
  } catch (error) {
    console.error(
      `Error processing page ${pageNumber} for keyword "${keyword}":`,
      error,
    );
    return [];
  }
}

