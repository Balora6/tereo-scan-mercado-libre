import express, { type Request, type Response } from "express";
import "dotenv/config";
import { getSupabaseClientAuthorized, supabaseClient } from "./database/supabase-client.ts";
import cors from "cors"
import {getMarketplaceById} from "./services/marketplace/queries.ts"
import {buildMultipleKeywordsBody} from "./scan_by_keywords_mercado_libre_listing/services/bulk.services.ts"
import { IListingResponse } from "./scan_by_keywords_mercado_libre_listing/utils/type.ts";
const app = express();

async function launchKeywordScan(
  req: Request,
  brandNames: string[],
  keywords: string[],
  marketplaceId: string,
  brandId: string,
): Promise<IListingResponse[]> {
    const marketplace = await getMarketplaceById(marketplaceId, req);
    const allResults: IListingResponse[] = [];
    const searchErrors: Array<{ query: string; error: string }> = [];

    for (const brandName of brandNames) {
        if (keywords.length === 0) {
            // If no keywords, search for brand name only
            const keywordSearch = brandName || "";
            console.log(`[Keyword Worker] Searching for brand: "${keywordSearch}"`);

            try {
                const listings = await buildMultipleKeywordsBody(req, {
                    brandNames: [brandName],
                    keywords: [],
                    marketplaceId: marketplaceId,
                    marketplace_url: marketplace?.website_url || "",
                    brandId: brandId,
                });

                if (listings && Array.isArray(listings)) {
                    allResults.push(...listings);
                }
            } catch (error) {
                const errorMessage = error instanceof Error
                    ? error.message
                    : String(error);
                console.error(
                    `[Keyword Worker] Error searching for brand "${keywordSearch}":`,
                    errorMessage,
                );
                searchErrors.push({ query: keywordSearch, error: errorMessage });
            }
        } else {
            for (const keyword of keywords) {
                // If keywords provided, search for brand name + keywords
                const keywordSearch = `${brandName} ${keyword}`;
                console.log(`[Keyword Worker] Searching for: "${keywordSearch}"`);
                try {
                    const listings = await buildMultipleKeywordsBody(req, {
                        brandNames: [brandName],
                        keywords: [keyword],
                        marketplaceId: marketplaceId,
                        marketplace_url: marketplace?.website_url || "",
                        brandId: brandId,
                    });

                    if (listings && Array.isArray(listings)) {
                        allResults.push(...listings);
                    }
                } catch (error) {
                    const errorMessage = error instanceof Error
                        ? error.message
                        : String(error);
                    console.error(
                        `[Keyword Worker] Error searching for "${keywordSearch}":`,
                        errorMessage,
                    );
                    searchErrors.push({ query: keywordSearch, error: errorMessage });
                }
            }
        }
    }

    return allResults;
}

app.use(express.json());
app.use(cors())

app.post("/scan-mercado-libre", async (req: Request, res: Response) => {
    try {
        const {brandId, marketplaceId, keywords, brandNames} = req.body
        const results = await launchKeywordScan(req, brandNames, keywords, marketplaceId, brandId)
        res.status(200).json({
            message: "Scan completed successfully",
            results: results,
            count: results.length
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error("[Scan Error]:", errorMessage);
        res.status(500).json({
            message: "Scan failed",
            error: errorMessage
        });
    }
});

app.listen(3000, () => {

  console.log("Server is running on port 3000");
});