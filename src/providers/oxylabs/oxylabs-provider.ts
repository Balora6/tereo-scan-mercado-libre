export class OxylabsProvider {
  private username: string | null = null;
  private password: string | null = null;
  private readonly MAX_RETRIES = 3;
  private readonly INITIAL_RETRY_DELAY = 1000;
  private readonly MAX_RETRY_DELAY = 30000;

  constructor() {
    this.username = process.env.OXYLABS_USERNAME || ""
    this.password = process.env.OXYLABS_PASSWORD || "";
  }

  private async fetchWithRetry(
    body: any,
    retryCount: number = 0,
  ): Promise<Response> {
    const response = await fetch("https://realtime.oxylabs.io/v1/queries", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Basic " + btoa(`${this.username}:${this.password}`),
      },
      body: JSON.stringify(body),
    });

    if (response.status === 429 && retryCount < this.MAX_RETRIES) {
      const retryAfter = response.headers.get("Retry-After");
      let delay: number;

      if (retryAfter) {
        delay = Math.min(parseInt(retryAfter, 10) * 1000, this.MAX_RETRY_DELAY);
      } else {
        delay = Math.min(
          this.INITIAL_RETRY_DELAY * Math.pow(2, retryCount),
          this.MAX_RETRY_DELAY,
        );
      }

      console.warn(
        `Oxylabs rate limit (429). Retry ${
          retryCount + 1
        }/${this.MAX_RETRIES} after ${delay}ms${
          retryAfter ? ` (Retry-After: ${retryAfter}s)` : ""
        }`,
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
      return this.fetchWithRetry(body, retryCount + 1);
    }

    return response;
  }

  async fetchAllContent(body: any): Promise<{ links: string[] }> {
    try {
      const response = await this.fetchWithRetry(body);

      if (!response.ok) {
        if (response.status === 429) {
          console.error(
            `Oxylabs rate limit exceeded after ${this.MAX_RETRIES} retries. Please reduce request frequency.`,
          );
        } else {
          console.error(
            `Oxylabs API error: ${response.status} ${response.statusText}`,
          );
        }
        return { links: [] };
      }

      const data = await response.json();
      if (!data.results || data.results.length === 0) {
        console.error("No results found in Oxylabs response");
        return { links: [] };
      }

      const result = data.results[0];

      if (result.message) {
        console.error("Oxylabs error message:", result.message);
        return { links: [] };
      }

      if (result.content?.message) {
        console.error("Oxylabs content error:", result.content.message);
        return { links: [] };
      }

      if (!result.content?.products) {
        console.error("Products not found in content:", result.content);
        return { links: [] };
      }

      return { links: result.content.products[0].link };
    } catch (error) {
      console.error("Error fetching content from Oxylabs:", error);
      return { links: [] };
    }
  }

  async fetchTotalResults(body: any): Promise<{ totalResults: string }> {
    try {
      const response = await this.fetchWithRetry(body);

      if (!response.ok) {
        if (response.status === 429) {
          console.error(
            `Oxylabs rate limit exceeded after ${this.MAX_RETRIES} retries. Please reduce request frequency.`,
          );
        } else {
          console.error(
            `Oxylabs API error: ${response.status} ${response.statusText}`,
          );
        }
        return { totalResults: "" };
      }

      const data = await response.json();
      if (!data.results || data.results.length === 0) {
        console.error("No results found in Oxylabs response");
        return { totalResults: "" };
      }

      const result = data.results[0];

      if (result.message) {
        console.error("Oxylabs error message:", result.message);
        return { totalResults: "" };
      }

      if (result.content?.message) {
        console.error("Oxylabs content error:", result.content.message);
        return { totalResults: "" };
      }

      if (!result.content?.total_results) {
        console.error("Total results not found in content:", result.content);
        return { totalResults: "" };
      }

      return { totalResults: result.content.total_results };
    } catch (error) {
      console.error("Error fetching content from Oxylabs:", error);
      return { totalResults: "" };
    }
  }

  async fetchSingleContent<T>(body: any): Promise<T | null> {
    try {
      const response = await this.fetchWithRetry(body);

      if (!response.ok) {
        if (response.status === 429) {
          console.error(
            `Oxylabs rate limit exceeded after ${this.MAX_RETRIES} retries. Please reduce request frequency.`,
          );
        } else {
          console.error(
            `Oxylabs API error: ${response.status} ${response.statusText}`,
          );
        }
        return null;
      }

      const data = await response.json();

      if (data.results && data.results[0]) {
        const result = data.results[0];

        if (result.message) {
          console.error("Oxylabs error message:", result.message);
          return null;
        }

        if (result.content?.message) {
          console.error("Oxylabs content error:", result.content.message);
          return null;
        }

        if (!result.content?.product?.length) {
          console.warn("No product found in Oxylabs response:", {
            hasResults: !!data.results,
            hasContent: !!result.content,
            hasProduct: !!result.content?.product,
            productLength: result.content?.product?.length,
            fullResponse: data,
          });
          return null;
        }

        return result.content.product[0] as T;
      }

      console.warn("No results found in Oxylabs response:", data);
      return null;
    } catch (error) {
      console.error("Error fetching content from Oxylabs:", error);
      return null;
    }
  }
}
