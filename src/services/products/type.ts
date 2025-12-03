export interface IProductIdentifiable {
  product_uuid: string;
  map_price?: number | null;
  currency?: string | null; // Currency of the MAP price
  priority_product?: boolean | null;
}
export interface IProductData {
  product_uuid: string;
  brand: string;
  product_name: string;
  sku: string;
  parent_asin?: string;
  asin?: string;
  item_number?: string;
  product_description: string;
  map_price: number;
  msrp: number;
  currency: string;
  priority_product: boolean;
  amazon_buy_box_won?: boolean;
  product_status: string;
  total_listings: number;
  total_sellers: number;
  current_map_violations: number;
  historical_infringement_value_removed?: number;
  map_compliance_rate?: number;
  primary_image_url?: string;
  additional_image_urls: string[];
  variations?: any; // Use a more specific type if possible
  upc_code?: string;
  ean_code?: string;
  gtin?: string;
  product_category?: string;
  date_added: Date;
  last_updated: Date;
}
