import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import { IListingResponse } from "../listings/type.ts";
import { IListingHistory } from "./type.ts";
import { ListingHistoryActionType } from "../../utils/constants.ts";
import { type Request } from "express";

const table = "ListingHistory";
const listingTable = "Listing";

export async function createListingHistory(
  req: Request,
  payload: IListingHistory,
) {
  const supabaseClient = await getSupabaseClientAuthorized(req);

  for (const listingUuid of payload.listing_uuid) {
    // Check for empty UUID
    if (!listingUuid || listingUuid.trim() === "") {
      console.error(
        `[ListingHistory] Error - empty UUID provided for action: ${payload.action_type}`,
      );
      continue;
    }

    const { data: existingData, error: existingDataError } =
      await supabaseClient
        .from(listingTable)
        .select("*")
        .eq("listing_uuid", listingUuid)
        .limit(1)
        .single();

    if (existingDataError) {
      console.error(
        `[ListingHistory] Error - Error fetching data for UUID ${listingUuid}: ${existingDataError.message} (action: ${payload.action_type})`,
      );
      continue;
    }

    // Determine which field to compare based on action type
    let oldValue: string | null = null;
    let shouldCreateHistory = false;

    switch (payload.action_type) {
      case ListingHistoryActionType.StatusChanged:
        oldValue = existingData?.listing_status;
        shouldCreateHistory =
          existingData?.listing_status !== payload.current_value;
        break;
      case ListingHistoryActionType.MAPStatusChanged:
        // use the old_value from additional_details since the listing
        // may have already been updated by the time this function is called
        oldValue = payload.additional_details.old_value;
        shouldCreateHistory = oldValue !== payload.current_value;
        break;
      case ListingHistoryActionType.StageChanged:
        oldValue = existingData?.listing_stage;
        shouldCreateHistory =
          existingData?.listing_stage !== payload.current_value;
        break;
      case ListingHistoryActionType.EnforcementChanged:
        oldValue = existingData?.listing_enforcement;
        shouldCreateHistory =
          existingData?.listing_enforcement !== payload.current_value;
        break;
      case ListingHistoryActionType.AuthenticityChanged:
        oldValue = existingData?.authenticity;
        shouldCreateHistory =
          existingData?.authenticity !== payload.current_value;
        break;
      case ListingHistoryActionType.EnforceAdminStageChanged:
        oldValue = existingData?.enforce_admin_stage;
        shouldCreateHistory =
          existingData?.enforce_admin_stage !== payload.current_value;
        break;
      case ListingHistoryActionType.ReListingChanged:
        oldValue = existingData?.re_listed_status ? "true" : "false";
        shouldCreateHistory =
          (existingData?.re_listed_status ? "true" : "false") !==
            payload.current_value;
        break;
      case ListingHistoryActionType.PriorityChanged:
        oldValue = existingData?.listing_priority ? "true" : "false";
        shouldCreateHistory =
          (existingData?.listing_priority ? "true" : "false") !==
            payload.current_value;
        break;
      case ListingHistoryActionType.StateChanged:
        oldValue = existingData?.listing_state;
        shouldCreateHistory =
          existingData?.listing_state !== payload.current_value;
        break;
      case ListingHistoryActionType.BuyBoxWinChanged:
      case ListingHistoryActionType.BuyBoxLostChanged:
        // use the old_value from additional_details since the listing
        // may have already been updated by the time this function is called
        oldValue = payload.additional_details?.old_value ||
          existingData?.amazon_buy_box_won;
        shouldCreateHistory = oldValue !== payload.current_value;
        break;
      default:
        // For any other action types, create history by default
        shouldCreateHistory = true;
        break;
    }

    if (shouldCreateHistory) {
      const { data, error } = await supabaseClient.from(table)
        .insert({
          listing_uuid: listingUuid,
          action_type: payload.action_type,
          new_data: payload.current_value,
          old_data: oldValue,
          changed_by: payload.changed_by || "bot@tereo.ai",
          brand_uuid: payload.brand_uuid,
          additional_details: payload.additional_details,
        });
      if (error) {
        console.error(
          "[ListingHistory Service] Error creating listing history:",
          error,
        );
        throw error;
      }

      console.log(
        `[ListingHistory Service] Listing history created successfully for action: ${payload.action_type}`,
      );
    }
  }
}
