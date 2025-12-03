import {
  CurrencyApiResponse,
  CurrencyConversionRequest,
  CurrencyConversionResponse,
} from "./types.ts";
import { roundToDecimals } from "../../utils/math.ts";

export class CurrencyProvider {
  private readonly API_KEY: string;
  private readonly BASE_URL = "https://api.currencyapi.com/v3/latest";
  private cache: Map<string, { rate: number; timestamp: number }> = new Map();
  private readonly CACHE_DURATION_MS = 12 * 60 * 60 * 1000; // 12 hours

  // Singleton instance
  private static instance: CurrencyProvider | null = null;

  constructor() {
    const apiKey = process.env.CURRENCY_API_KEY;
    if (!apiKey) {
      throw new Error("CURRENCY_API_KEY environment variable is required");
    }
    this.API_KEY = apiKey;
  }

  // Get singleton instance
  public static getInstance(): CurrencyProvider {
    if (!CurrencyProvider.instance) {
      CurrencyProvider.instance = new CurrencyProvider();
    }
    return CurrencyProvider.instance;
  }

  /**
   * Get cache key for currency pair
   */
  private getCacheKey(from: string, to: string): string {
    return `${from.toUpperCase()}_${to.toUpperCase()}`;
  }

  /**
   * Check if cached rate is still valid
   */
  private isRateValid(timestamp: number): boolean {
    const now = Date.now();
    return (now - timestamp) < this.CACHE_DURATION_MS;
  }

  /**
   * Get cached rate if available and valid
   */
  private getCachedRate(from: string, to: string): number | null {
    const cacheKey = this.getCacheKey(from, to);
    const cached = this.cache.get(cacheKey);

    if (cached && this.isRateValid(cached.timestamp)) {
      console.log(
        `[CurrencyProvider] Using cached rate for ${from} to ${to}: ${cached.rate}`,
      );
      return cached.rate;
    }

    return null;
  }

  /**
   * Cache a rate with timestamp
   */
  private cacheRate(from: string, to: string, rate: number): void {
    const cacheKey = this.getCacheKey(from, to);
    this.cache.set(cacheKey, {
      rate,
      timestamp: Date.now(),
    });
    console.log(`[CurrencyProvider] Cached rate for ${from} to ${to}: ${rate}`);
  }

  /**
   * Fetch exchange rate from CurrencyAPI
   */
  private async fetchRate(from: string, to: string): Promise<number> {
    // Check cache first
    const cachedRate = this.getCachedRate(from, to);
    if (cachedRate !== null) {
      return cachedRate;
    }

    const url =
      `${this.BASE_URL}?apikey=${this.API_KEY}&base_currency=${from.toUpperCase()}&currencies=${to.toUpperCase()}`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `CurrencyAPI request failed: ${response.status} ${response.statusText}`,
        );
      }

      const data: CurrencyApiResponse = await response.json();

      console.log(`[CurrencyProvider] Fetching rate from ${from} to ${to}`);

      // CurrencyAPI v3 returns data in a different format
      if (!data.data || !data.data[to.toUpperCase()]) {
        throw new Error(
          `CurrencyAPI did not return rate for ${to}. Response: ${
            JSON.stringify(data)
          }`,
        );
      }

      const rate = data.data[to.toUpperCase()].value;

      // Cache the rate
      this.cacheRate(from, to, rate);

      return rate;
    } catch (error) {
      console.error(
        `[CurrencyProvider] Error fetching rate for ${from} to ${to}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Convert currency amount
   */
  async convertCurrency(
    request: CurrencyConversionRequest,
  ): Promise<CurrencyConversionResponse> {
    const { from, to, amount } = request;

    // Handle same currency conversion
    if (from.toUpperCase() === to.toUpperCase()) {
      return {
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        amount,
        convertedAmount: amount,
        rate: 1,
        timestamp: new Date(),
        source: "CurrencyAPI",
      };
    }

    try {
      console.log(`[CurrencyProvider] Converting ${amount} ${from} to ${to}`);
      const rate = await this.fetchRate(from, to);
      const convertedAmount = roundToDecimals(amount * rate, 2);

      return {
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        amount,
        convertedAmount,
        rate: roundToDecimals(rate, 4),
        timestamp: new Date(),
        source: "CurrencyAPI",
      };
    } catch (error) {
      console.error(
        `[CurrencyProvider] Currency conversion failed for ${from} to ${to}:`,
        error,
      );
      throw error;
    }
  }

  async getCurrencySymbol(code: string): Promise<string | null> {
    const url = `https://api.currencyapi.com/v3/currencies?apikey=${this.API_KEY}&currencies=${code.toUpperCase()}`;

    const res = await fetch(url);
    const data = await res.json();

    const item = data.data[code.toUpperCase()];
    return item?.symbol ?? null;
  }
}
