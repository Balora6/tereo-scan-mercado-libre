import { ListingHistoryActionType } from "../../utils/constants.ts";

export interface IListingHistory {
  listing_uuid: string[];
  action_type: ListingHistoryActionType;
  current_value: string;
  changed_by?: string;
  brand_uuid: string;
  old_data?: string;
  additional_details?: any;
}
