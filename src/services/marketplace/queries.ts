import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import { IMarketplaceData } from "./type.ts";
import { type Request, type Response } from "express";

const MARKETPLACE_TABLE = "Marketplace";

export const getMarketplaceById = async (
  uuid: string,
  req: Request,
): Promise<IMarketplaceData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data, error } = await supabaseClient
      .from(MARKETPLACE_TABLE)
      .select("*")
      .eq("marketplace_uuid", uuid)
      .single();

    if (error) {
      return null;
    }

    return data || null;
  } catch (error: any) {
    throw new Error(
      `Failed to fetch marketplace: ${error.message}`,
    );
  }
};
