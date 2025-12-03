import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import { SellerHistoryActionType, SellerStatus } from "../../utils/constants.ts";
import {
  getBuyBoxWonListings,
  selectListingBuyBox,
} from "../authorized_storefronts/queries.ts";
import { type Request } from "express"; 

/**
 * Create a seller history record when seller status changes
 */
export async function createSellerHistory(
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  oldStatus: string | number | null,
  newStatus: string | number,
  changedBy: string | null,
  req: Request,
  actionType?: SellerHistoryActionType,
): Promise<void> {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);

    const { error } = await supabaseClient
      .from("SellerHistory")
      .insert({
        seller_uuid: sellerUuid,
        brand_uuid: brandUuid,
        marketplace_uuid: marketplaceUuid,
        action_type: actionType ?? SellerHistoryActionType.StatusChanged,
        old_data: oldStatus,
        new_data: newStatus,
        changed_by: changedBy,
        date_added: new Date(),
      });

    if (error) {
      console.error("Error creating seller history:", error);
      // Don't throw - history tracking shouldn't break the main flow
    }
  } catch (error) {
    console.error("Error in createSellerHistory:", error);
    // Don't throw - history tracking shouldn't break the main flow
  }
}

/**
 * Get the last non-rejected status for a seller
 * This is used to restore a seller's status when they get new listings after being rejected
 */
export async function getLastNonRejectedStatus(
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  req: Request,
): Promise<SellerStatus | null> {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);

    // Get the most recent status change where old_data was not Rejected
    const { data, error } = await supabaseClient
      .from("SellerHistory")
      .select("old_data")
      .eq("seller_uuid", sellerUuid)
      .eq("brand_uuid", brandUuid)
      .eq("marketplace_uuid", marketplaceUuid)
      .eq("action_type", SellerHistoryActionType.StatusChanged)
      .neq("old_data", SellerStatus.Rejected)
      .not("old_data", "is", null)
      .order("date_added", { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== "PGRST116") { // PGRST116 is "not found" error
      console.error("Error getting last non-rejected status:", error);
      return null;
    }

    if (data && data.old_data) {
      // Validate that it's a valid SellerStatus
      if (Object.values(SellerStatus).includes(data.old_data as SellerStatus)) {
        return data.old_data as SellerStatus;
      }
    }

    // If no history found, default to New status
    return SellerStatus.New;
  } catch (error) {
    console.error("Error in getLastNonRejectedStatus:", error);
    return SellerStatus.New;
  }
}

/**
 * Get the current status from the most recent history record
 */
export async function getCurrentStatusFromHistory(
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  req: Request,
): Promise<SellerStatus | null> {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from("SellerHistory")
      .select("new_data")
      .eq("seller_uuid", sellerUuid)
      .eq("brand_uuid", brandUuid)
      .eq("marketplace_uuid", marketplaceUuid)
      .eq("action_type", SellerHistoryActionType.StatusChanged)
      .order("date_added", { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("Error getting current status from history:", error);
      return null;
    }

    if (data && data.new_data) {
      // Validate that it's a valid SellerStatus
      if (Object.values(SellerStatus).includes(data.new_data as SellerStatus)) {
        return data.new_data as SellerStatus;
      }
    }

    return null;
  } catch (error) {
    console.error("Error in getCurrentStatusFromHistory:", error);
    return null;
  }
}

async function createSellerBuyBoxHistory(
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  listingUuids: string[],
  req: Request,
): Promise<void> {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const {
      data: authorizedStorefrontsSeller,
      error: authorizedStorefrontsSellerError,
    } = await supabaseClient
      .from("AuthorizedStorefronts")
      .select("*")
      .eq("seller_uuid", sellerUuid)
      .eq("account_uuid", brandUuid)
      .eq("marketplace_uuid", marketplaceUuid)
      .eq("is_active", true)
      .maybeSingle();
    if (authorizedStorefrontsSellerError) {
      console.error(
        "Error in createSellerBuyBoxHistory:",
        authorizedStorefrontsSellerError,
      );
    }

    if (authorizedStorefrontsSeller) {
      const { buyBoxWonCount, buyBoxLostCount } = await selectListingBuyBox(
        sellerUuid,
        brandUuid,
        marketplaceUuid,
        listingUuids,
        req,
      );
      if (buyBoxWonCount > 0) {
        await createSellerHistory(
          sellerUuid,
          brandUuid,
          marketplaceUuid,
          0,
          buyBoxWonCount,
          "bot@tereo.ai",
          req,
          SellerHistoryActionType.BuyBoxWinChanged,
        );
      }
      if (buyBoxLostCount > 0) {
        await createSellerHistory(
          sellerUuid,
          brandUuid,
          marketplaceUuid,
          0,
          buyBoxLostCount,
          "bot@tereo.ai",
          req,
          SellerHistoryActionType.BuyBoxLostChanged,
        );
      }
      const winRateListings = await getBuyBoxWonListings(brandUuid, req);
      if (winRateListings > 0) {
        await createSellerHistory(
          sellerUuid,
          brandUuid,
          marketplaceUuid,
          0,
          winRateListings,
          "bot@tereo.ai",
          req,
          SellerHistoryActionType.WinRateChanged,
        );
      }
    }
  } catch (error) {
    console.error("Error in createSellerBuyBoxHistory:", error);
  }
}

export async function createSellerDetectedHistory(
  sellerUuid: string,
  brandUuid: string,
  marketplaceUuid: string,
  totalListing: number,
  listingUuids: string[],
  req: Request,
): Promise<void> {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);

    const { data: existingFirstDetected, error: existingFirstDetectedError } =
      await supabaseClient
        .from("SellerHistory")
        .select("action_type, new_data, old_data")
        .eq("seller_uuid", sellerUuid)
        .eq("brand_uuid", brandUuid)
        .eq("marketplace_uuid", marketplaceUuid)
        .eq("action_type", SellerHistoryActionType.FirstDetected);
    if (existingFirstDetectedError) {
      console.error(
        "Error creating seller history:",
        existingFirstDetectedError,
      );
      throw new Error("Error creating seller history:", existingFirstDetectedError)

    }

    const { data: existingSellerHistory, error: existingSellerHistoryError } =
      await supabaseClient
        .from("SellerHistory")
        .select("action_type, new_data, old_data")
        .eq("seller_uuid", sellerUuid)
        .eq("brand_uuid", brandUuid)
        .eq("marketplace_uuid", marketplaceUuid)
        .not("action_type", "eq", "FirstStatus");
    if (existingSellerHistoryError) {
      console.error(
        "Error creating seller history:",
        existingSellerHistoryError,
      );
      throw new Error("Error creating seller history:", existingSellerHistoryError)
    }

    if (
      existingFirstDetected.length === 0 &&
      (existingSellerHistory?.length ?? 0) === 0 && totalListing > 0
    ) {
      await createSellerHistory(
        sellerUuid,
        brandUuid,
        marketplaceUuid,
        "0",
        `${totalListing}`,
        "bot@tereo.ai",
        req,
        SellerHistoryActionType.FirstDetected,
      );
    } else if (
      (existingFirstDetected.length > 0 || (existingSellerHistory?.length ?? 0) > 0) &&
      totalListing > 0
    ) {
      await createSellerHistory(
        sellerUuid,
        brandUuid,
        marketplaceUuid,
        "0",
        `${totalListing}`,
        "bot@tereo.ai",
        req,
        SellerHistoryActionType.ScannedDetected,
      );
    }
    await createSellerBuyBoxHistory(
      sellerUuid,
      brandUuid,
      marketplaceUuid,
      listingUuids,
      req,
    );
  } catch (error) {
    console.error("Error in createSellerDetectedHistory:", error);
  }
}
