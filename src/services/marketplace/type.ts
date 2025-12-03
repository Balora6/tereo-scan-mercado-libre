export interface IMarketplaceIdentifiable {
  marketplace_uuid: string;
}

export interface IMarketplaceData extends IMarketplaceIdentifiable {
  currency?: string;
  marketplace_name: string;
  website_url: string;
  type: string;
  supported_regions: string | null;
  supported_subregion: string | null;
  country: string | null;
  api_provider: string | null;
  api_status: string;
  additional_notes: string | null;
}
