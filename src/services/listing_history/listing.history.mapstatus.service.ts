import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import { IListingHistory } from "./type.ts";
import { type Request } from "express";
const table = "ListingHistory";

export async function createListingHistoryMapStatus(
  req: Request,
  payload: IListingHistory,
) {
  const supabaseClient = await getSupabaseClientAuthorized(req);
  
  for (const listingUuid of payload.listing_uuid) {
    if (!listingUuid || listingUuid.trim() === "") {
      console.error(
        `[ListingHistory MAPStatusChanged Service] Error - empty UUID provided`,
      );
      continue;
    }

    const { data, error } = await supabaseClient.from(table)
      .insert({
        listing_uuid: listingUuid,
        action_type: payload.action_type,
        new_data: payload.current_value,
        old_data: payload.old_data,
        changed_by: payload.changed_by || "bot@tereo.ai",
        brand_uuid: payload.brand_uuid,
        additional_details: payload.additional_details,
      });
    if (error) {
      console.error(
        "[ListingHistory MAPStatusChanged Service] Error creating listing history:",
        error,
      );
      throw error;
    }
  }
}
