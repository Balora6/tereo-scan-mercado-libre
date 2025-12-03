export interface CurrencyConversionRequest {
  from: string;
  to: string;
  amount: number;
}

export interface CurrencyConversionResponse {
  from: string;
  to: string;
  amount: number;
  convertedAmount: number;
  rate: number;
  timestamp: Date;
  source: string;
}

export interface CurrencyApiResponse {
  meta: {
    last_updated_at: string;
  };
  data: {
    [currency: string]: {
      code: string;
      value: number;
    };
  };
}
