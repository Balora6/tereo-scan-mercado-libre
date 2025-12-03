import { getSupabaseClientAuthorized } from "../../database/supabase-client.ts";
import { type Request } from "express"; 
import { ScanStatus, ScanType } from "../../utils/constants.ts";

export type ScanActivity = {
  id?: string;
  marketplace_id: string;
  scan_type?: ScanType;
  target_value?: string;
  total_listings?: number;
  total_sellers?: number;
  found_sellers?: number;
  found_listings?: number;
  inactive_listings?: number;
  inactive_asins?: string[];
  scan_date?: Date;
  completed_at?: Date;
  status?: ScanStatus;
  error_message?: string;
  not_found_asins?: string[];
  not_found_item_ids?: string[];
  created_at?: Date;
  updated_at: Date;
  user_uuid?: string;
  brand_uuid?: string;
};

export async function createScanActivity(req: Request, data: ScanActivity) {
  data.status = ScanStatus.PENDING;
  const supabaseClient = await getSupabaseClientAuthorized(req);
  const { data: result, error } = await supabaseClient
    .from("ScanActivity")
    .insert(data)
    .select()
    .single();

  if (error) throw error;

  return result;
}

export async function updateScanActivity(
  req: Request,
  id: string,
  data: ScanActivity,
) {
  // Get existing scan activity to preserve any fields not being updated
  const supabaseClient = await getSupabaseClientAuthorized(req);
  const { data: existingScan, error: existingError } = await supabaseClient
    .from("ScanActivity")
    .select()
    .eq("id", id)
    .single();

  const total_listings = existingScan?.total_listings || 0;
  const total_sellers = existingScan?.total_sellers || 0;
  const found_sellers = existingScan?.found_sellers || 0;
  const found_listings = existingScan?.found_listings || 0;
  const inactive_listings = existingScan?.inactive_listings || 0;
  const inactive_asins = existingScan?.inactive_asins || [];
  const not_found_asins = existingScan?.not_found_asins || [];
  const not_found_item_ids = existingScan?.not_found_item_ids || [];

  // Append new values to existing arrays and counts
  // For total_listings, use the new value directly (not cumulative) to ensure accurate count
  data.total_listings = data.total_listings || total_listings;
  data.total_sellers = (data.total_sellers || 0) + total_sellers;
  data.found_sellers = data.found_sellers !== undefined
    ? data.found_sellers
    : found_sellers;
  data.found_listings = data.found_listings !== undefined
    ? data.found_listings
    : found_listings;
  data.inactive_listings = (data.inactive_listings || 0) + inactive_listings;
  data.inactive_asins = [
    ...new Set([...(data.inactive_asins || []), ...inactive_asins]),
  ];
  data.not_found_asins = [
    ...new Set([...(data.not_found_asins || []), ...not_found_asins]),
  ];
  data.not_found_item_ids = [
    ...new Set([...(data.not_found_item_ids || []), ...not_found_item_ids]),
  ];

  if (existingError) throw existingError;

  // Merge existing data with updates
  data = { ...existingScan, ...data };

  const { data: result, error } = await supabaseClient
    .from("ScanActivity")
    .update(data)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return result;
}

export class ScanService {
  private req: Request;

  constructor(req: Request) {
    this.req = req;
  }

  private async getClient() {
    return await getSupabaseClientAuthorized(this.req);
  }

  async createScanActivity(data: {
    marketplace_id: string;
    scan_type: ScanType;
    target_value: string;
    user_uuid?: string;
    brand_uuid?: string;
  }) {
    const supabase = await this.getClient();
    const { data: result, error } = await supabase
      .from("ScanActivity")
      .insert({
        marketplace_id: data.marketplace_id,
        scan_type: data.scan_type,
        target_value: data.target_value,
        user_uuid: data.user_uuid,
        brand_uuid: data.brand_uuid,
        status: "PENDING",
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    console.log(result);
    if (error) throw error;
    return result;
  }

  async updateScanActivityStatus(
    id: string,
    status: string,
    errorMessage?: string,
  ) {
    const supabase = await this.getClient();
    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (status === "COMPLETED") {
      updateData.completed_at = new Date().toISOString();
    }

    if (errorMessage) {
      updateData.error_message = errorMessage;
    }

    const { data, error } = await supabase
      .from("ScanActivity")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateScanStats(
    id: string,
    stats: {
      total_listings?: number;
      total_sellers?: number;
      found_sellers?: number;
      found_listings?: number;
      inactive_listings?: number;
      inactive_asins?: string[];
    },
  ) {
    const supabase = await this.getClient();
    const { data, error } = await supabase
      .from("ScanActivity")
      .update({
        ...stats,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getScanActivityById(id: string) {
    const supabase = await this.getClient();
    const { data: activity, error } = await supabase
      .from("ScanActivity")
      .select(
        `
        *,
        marketplace:marketplace_id(*)
      `,
      )
      .eq("id", id)
      .single();

    if (error) throw error;
    return activity;
  }

  async getUserScanActivities(
    user_uuid: string,
    options?: {
      page?: number;
      limit?: number;
      status?: string;
      scan_type?: ScanType;
      marketplace_id?: string;
    },
  ) {
    const supabase = await this.getClient();
    const page = options?.page || 1;
    const limit = options?.limit || 10;
    const start = (page - 1) * limit;
    const end = start + limit - 1;

    let query = supabase
      .from("ScanActivity")
      .select(
        `
        *,
        marketplace:marketplace_id(*)
      `,
        { count: "exact" },
      )
      .eq("user_uuid", user_uuid);

    if (options?.status) {
      query = query.eq("status", options.status);
    }

    if (options?.scan_type) {
      query = query.eq("scan_type", options.scan_type);
    }

    if (options?.marketplace_id) {
      query = query.eq("marketplace_id", options.marketplace_id);
    }

    const { data, error, count } = await query
      .order("scan_date", { ascending: false })
      .range(start, end);

    if (error) throw error;

    return {
      items: data,
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    };
  }

  async deleteScanActivity(id: string) {
    const supabase = await this.getClient();
    const { data: deletedActivity, error: deleteActivityError } = await supabase
      .from("ScanActivity")
      .delete()
      .eq("id", id)
      .select()
      .single();

    if (deleteActivityError) throw deleteActivityError;

    return deletedActivity;
  }
}
