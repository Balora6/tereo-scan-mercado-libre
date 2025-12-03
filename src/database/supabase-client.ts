import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Request as ExpressRequest } from "express";
const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE_ROLE_KEY =  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";
let supabaseClient: SupabaseClient;
try {
  
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
    },
    // Enable debug mode to see more detailed errors
    global: {
      headers: {
        "X-Client-Info": "supabase-js-debug",
      },
    },
  });
  // console.log("✅ Supabase client created successfully!");
} catch (error) {
  console.error("❌ Failed to create Supabase client:", error);
}

export async function getSupabaseClientAuthorized(
  req: ExpressRequest,
  isSuperAdmin?: boolean,
): Promise<SupabaseClient> {
  // Check if service role should be used for background operations
  const useServiceRole = req.headers["x-use-service-role"] === "true";
  const _hasAuthHeader = req.headers["authorization"];


  // console.log(`[DEBUG] getSupabaseClientAuthorized - useServiceRole: ${useServiceRole}, hasAuthHeader: ${hasAuthHeader}, isSuperAdmin: ${isSuperAdmin}`);

  // For super admin operations or background operations, use service role key directly
  if (isSuperAdmin || useServiceRole) {
    // console.log(`Creating service role client for ${isSuperAdmin ? 'SuperAdmin' : 'Background Operation'}`);
    const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      db: {
        schema: "public",
      },
    });
    // console.log("Service role client created successfully");
    return client;
  }
const authHeader = req.headers["authorization"];

  if (!authHeader) {
    throw new Error("No authorization header provided");
  }

  if (!authHeader.startsWith("Bearer ")) {
    throw new Error("Invalid authorization header format");
  }

  // Extract the token from the Authorization header
  const token = authHeader.replace("Bearer ", "");

  try {

    const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          "Authorization": `Bearer ${token}`,
          "X-Client-Info": "supabase-js-debug",
        },
      },
    });
    // console.log(
    //   "✅ Supabase client created successfully! getSupabaseClientAuthorized",
    // );

    // For non-service-role tokens, verify the user is authenticated
    const { data: { user }, error: authError } = await client.auth.getUser();

    if (authError) {
      console.error("Authentication error:", authError);
      throw new Error(authError.message);
    }

    if (!user) {
      throw new Error("User not found");
    }

    return client;
  } catch (error) {
    console.error("❌ Failed to create authenticated Supabase client:", error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error("Failed to create authenticated client");
  }
}

export { supabaseClient };
