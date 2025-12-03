export interface IBaseListingResponse {
  listing_uuid?: string;
  asin: string | null;
  item_number: string | null;
}

export interface IPriceHistory {
  date: string;
  price: number;
  currency: string;
}

interface VariationAttribute {
  asin: string;
  title: string;
  dimensions: { name: string; value: string }[];
}

interface IUnitsSoldHistory {
  date: string;
  monthly_sales_estimate?: number;
}

export interface IListingResponse extends IBaseListingResponse {
  product_uuid?: string;
  product_title: string;
  product_image_urls: string[];
  listing_url: string;
  sku: string;
  currency: string;
  symbol: string;
  price: number;
  brand_name: string;
  brand_uuid: string;
  price_history: IPriceHistory[];
  variation_attributes: VariationAttribute[];
  units_available: number | null;
  units_sold: number | null;
  is_fulfilled: boolean | false;
  maximum_order_quantity: number;
  minimum_order_quantity: number;
  map_compliance_status: string;
  amazon_buy_box_won: string;
  marketplaceMarketplace_uuid: string;
  parent_asin: string;
  condition?: string;
  offer_id?: string;
  listing_type?: string;
  listing_status?: string;
  listing_enforcement?: string;
  listing_stage?: string;
  listing_state?: string;
  enforcement_status?: string;
  enforce_admin_stage?: string;
  listing_priority?: boolean;
  re_listed_status?: boolean;
  authenticity?: string;
  listing_note?: string;
  date_first_detected: Date;
  last_checked: Date;
  // MAP Currency Conversion fields
  map_currency_source?: string;
  map_conversion_rate?: number;
  map_conversion_timestamp?: Date;
  map_price_converted?: number;
}

export interface IListingData {
  listing_uuid: string;
  product_uuid: string | null;
  marketplaceMarketplace_uuid: string;
  product_title: string;
  product_image_urls: string[];
  brand_uuid: string;
  brand_name: string;
  sku: string | null;
  parent_asin: string | null;
  asin: string | null;
  item_number: string | null;
  price: number;
  currency: string;
  price_history: IPriceHistory[];
  variation_attributes: IListingVariationAttribute[] | null;
  units_available: number | null;
  units_sold: number | null;
  listing_status: string;
  seller_status: string;
  enforcement_status: string;
  map_compliance_status: string;
  amazon_buy_box_won: string | null;
  date_first_detected: Date;
  last_checked: Date;
  authenticity: string;
  listing_note: string | null;
}

export interface IListingVariationAttribute {
  link: string;
  price: number;
}

export interface ISuccessfulListingsResponse extends IBaseListingResponse {
  listing_uuid: string;
  asin: string | null;
  item_number: string | null;
  statusCode: number;
}

export interface IFailedListingsResponse {
  asin: string | null;
  item_number: string | null;
  statusCode: number;
  message?: string;
}

export type TListingsResponse =
  | ISuccessfulListingsResponse
  | IFailedListingsResponse;

export type TListingUnitsAvailableResponse =
  & Omit<IBaseListingResponse, "listing_uuid">
  & {
    listing_uuid: string | null;
    units_available: number | null;
    statusCode: number;
  };

export type TListingUnitsSoldResponse =
  & Omit<IBaseListingResponse, "listing_uuid">
  & {
    listing_uuid: string | null;
    units_sold?: number;
    statusCode: number;
    units_sold_history?: IUnitsSoldHistory[];
  };
