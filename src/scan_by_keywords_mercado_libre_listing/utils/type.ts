export interface IKeywordListing {
  keywords: string[];
  brandId: string;
  marketplaceId: string;
  marketplace_url: string;
  brandNames?: string[];
}

export interface IListingResponse {
  listingTitle: string;
  price: string;
  currency: string;
  brand: string;
  listingUrl: string;
  allImages: string[];
  itemId: string;
  marketplaceId: string;
  sellerName: string;
  sellerPhotoUrl: string;
  sellerUrl: string;
  brandId: string;
  sellerId: string;
  officialStoreId: string;
  unitsAvailable: number;
  data_from_json?: string[];
  item_condition_json?: string[];
  itemCondition?: string;
  description?: string;
}
