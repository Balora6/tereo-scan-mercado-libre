import { ApiResponse } from "@utils/api-response.ts";

export function withResponse(
  handler: (req: Request) => Promise<any>,
  statusCode: number = 200,
) {
  return async (req: Request) => {
    try {
      const result = await handler(req);

      if (result instanceof Response) return result;

      return ApiResponse.success(result, statusCode);
    } catch (error) {
      return ApiResponse.error(
        error,
      );
    }
  };
}
