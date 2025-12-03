import { getSupabaseClientAuthorized } from "../../database/supabase-client";
import { IProductData } from "./type.ts";
import { type Request } from "express";
const PRODUCT_TABLE = "Product";
const BRAND_TABLE = "Brand";


export const getProductByItemIdAndBrandId = async (
  itemId: string,
  brandId: string,
  req: Request,
): Promise<IProductData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);
    const { data: brandData, error: brandError } = await supabaseClient
      .from(BRAND_TABLE)
      .select("*")
      .eq("account_uuid", brandId)
      .maybeSingle();

    if (brandError) {
      console.error(`Error fetching brand by ID ${brandId}:`, brandError);
      return null;
    }

    if (!brandData) {
      console.error(`Brand not found for ID ${brandId}`);
      return null;
    }
    const { data, error } = await supabaseClient
      .from(PRODUCT_TABLE)
      .select("*")
      .eq("item_number", itemId)
      .eq("brand", brandData.name)
      .maybeSingle();

    if (error) {
      console.error(
        `Error fetching product by item ID ${itemId} and brand ID ${brandId}:`,
        error,
      );
      return null;
    }

    if (!data) {
      return null;
    }

    return data;
  } catch (error) {
    console.error(`Failed to fetch product by item ID ${itemId}:`, error);
    return null;
  }
};

export const getProductByAsinAndBrandId = async (
  asin: string,
  brandId: string,
  req: Request,
): Promise<IProductData | null> => {
  try {
    const supabaseClient = await getSupabaseClientAuthorized(req);

    // First get the brand data to get the brand name
    const { data: brandData, error: brandError } = await supabaseClient
      .from(BRAND_TABLE)
      .select("*")
      .eq("account_uuid", brandId)
      .maybeSingle();

    if (brandError) {
      console.error(`Error fetching brand by ID ${brandId}:`, brandError);
      return null;
    }

    if (!brandData) {
      console.error(`Brand not found for ID ${brandId}`);
      return null;
    }

    // Use the 'name' field from Brand table (mapped from brand_name in Prisma)
    const brandName = brandData.name;

    // Then get the product by ASIN and brand name
    const { data, error } = await supabaseClient
      .from(PRODUCT_TABLE)
      .select("*")
      .eq("asin", asin)
      .eq("brand", brandName)
      .maybeSingle();

    if (error) {
      console.error(
        `Error fetching product by ASIN ${asin} and brand ID ${brandId}:`,
        error,
      );
      return null;
    }

    if (!data) {
      return null;
    }

    return data;
  } catch (error) {
    console.error(
      `Failed to fetch product by ASIN ${asin} and brand ID ${brandId}:`,
      error,
    );
    return null;
  }
};
