import express, { type Request, type Response } from "express";
import "dotenv/config";
import { getSupabaseClientAuthorized, supabaseClient } from "./database/supabase-client.ts";
import cors from "cors"
import {getMarketplaceById} from "./services/marketplace/queries.ts"
import {buildMultipleKeywordsBody} from "./scan_by_keywords_mercado_libre_listing/services/bulk.services.ts"
const app = express();

async function launchKeywordScan(
  req: Request,
  brandNames: string[],
  keywords: string[],
  marketplaceId: string,
  brandId: string,
): Promise<void> {
    const client = await getSupabaseClientAuthorized(req, true)

    const {data: scanActivity, error} = await client.from("ScanActivity").insert({
        marketplace_id: marketplaceId,
        scan_type: "KEYWORD",
        status: "PENDING",
        brand_uuid: brandId,
        updated_at: new Date(),
        target_value: brandNames.join(",") + " -> " + keywords.join(",")
    }).select("*").single();

    if(error){
        console.log(error)
    }

    const marketplace = await getMarketplaceById(marketplaceId, req);
    const allResults: any[] = [];
    const searchErrors: Array<{ query: string; error: string }> = [];

    // console.log(scanActivity)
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
          }, scanActivity.id);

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
            }, scanActivity.id);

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
}

app.use(express.json());
app.use(cors())

app.post("/scan-mercado-libre", async (req: Request, res: Response) => {

    const {brandId, marketplaceId, keywords, brandNames} = req.body
    await launchKeywordScan(req,brandNames, keywords, marketplaceId, brandId)
    res.status(200).json({message: "Scan completed successfully"});
});

app.listen(3000, () => {

  console.log("Server is running on port 3000");
});