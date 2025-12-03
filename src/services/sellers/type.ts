
interface IStructuredAddress {
  address1: string;
  city: string;
  state: string;
  zipcode: string;
  postalcode: string;
  country: string;
}

export interface ISellerIdentifiable {
  seller_id: string;
  seller_uuid: string;
}

export interface ISellerData {
  seller_uuid?: string;
  seller_id: string;
  seller_name: string;
  profile_photo_url: string | null;
  seller_profile_url: string | null;
  total_reviews: number | null;
  contact_methods: string[];
  seller_rating: number | null;
  email_address?: string;
  phone_number?: string;
  physical_address?: string | IStructuredAddress;
  seller_note?: string | null;
  map_compliance_status: string;
  last_updated: Date;
}

export interface ISellerBrandData {
  id: string;
  seller_uuid: string;
  brand_uuid: string;
  marketplace_uuid: string;
  email_address: string | null;
  seller_profile_url: string | null;
  seller_business_name: string | null;
  physical_address: string | IStructuredAddress;
  phone_number: string | null;
  seller_note: string | null;
  seller_status: string;
  seller_stage: string;
  seller_admin_stage: string;
  enforcement_status: string;
  seller_investigation: string;
  map_compliance_status: string;
  seller_state: string;
  known_counterfeiter: boolean;
  priority_seller: boolean;
  admin_priority_seller: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ISellerProductData {
  id: string;
  seller_uuid: string;
  product_uuid: string;
  authorization_status: string;
  first_detected: Date;
  last_updated: Date;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ISellerMarketplaceData {
  id: string;
  seller_uuid: string;
  marketplace_uuid: string;
  created_at: Date;
  updated_at: Date;
}

export interface ISellerListingData {
  seller_uuid: string;
  listing_uuid: string;
  brand_uuid: string;
  created_at: Date;
  updated_at: Date;
}

export interface ISellerResponse extends ISellerIdentifiable {
  seller_name: string;
  profile_photo_url?: string;
  seller_profile_url?: string;
  total_reviews?: number;
  contact_methods: string[];
  seller_rating?: number;
  email_address?: string;
  phone_number?: string;
  physical_address?: string;
  seller_note?: string | null;
  map_compliance_status: string;
  last_updated: Date;
}

export interface IRainforestRequestInfo {
  success: boolean;
  credits_used: number;
  overage_used: number;
  credits_used_this_request: number;
  credits_remaining: number;
  credits_reset_at: string;
}

export interface IRainforestRequestParameters {
  amazon_domain: string;
  seller_id: string;
  type: string;
}

export interface IRainforestRequestMetadata {
  created_at: string;
  processed_at: string;
  total_time_taken: number;
  amazon_url: string;
}

export interface ISellerDetails {
  name: string;
  store_link: string;
  logo: string;
  rating: number;
  ratings_total: number;
  ratings_total_percentage: number;
  business_name: string;
  business_address: string;
  business_address_rows: string[];
  about_this_seller: string;
  detailed_information: string;
}

export interface IFeedbackPeriod {
  positive_percent: number;
  neutral_percent: number;
  negative_percent: number;
  count: number;
}

export interface IFeedbackSummary {
  thirty_days: IFeedbackPeriod;
  ninety_days: IFeedbackPeriod;
  twelve_months: IFeedbackPeriod;
  lifetime: IFeedbackPeriod;
}

export interface IFeedbackItem {
  rating: number;
  body: string;
  rater: string;
}

export interface IRainforestSellerResponse {
  request_info: IRainforestRequestInfo;
  request_parameters: IRainforestRequestParameters;
  request_metadata: IRainforestRequestMetadata;
  seller_details: ISellerDetails;
  feedback_summary: IFeedbackSummary;
  feedback: IFeedbackItem[];
}
