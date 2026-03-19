import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

interface ProvisionTenantBody {
  tenantName: string;
  tenantSlug: string;
  storeName: string;
  storeCode: string;
  adminUserId: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "");
    if (!token) {
      return new Response(JSON.stringify({ success: false, error: "Missing auth token" }), {
        status: 401,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerAuth, error: callerError } = await supabase.auth.getUser(token);
    if (callerError || !callerAuth?.user?.id) {
      return new Response(JSON.stringify({ success: false, error: "Invalid caller token" }), {
        status: 401,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const { data: callerProfile } = await supabase
      .from("profiles")
      .select("id, user_type")
      .eq("id", callerAuth.user.id)
      .maybeSingle();

    if (callerProfile?.user_type !== "super_admin") {
      return new Response(JSON.stringify({ success: false, error: "Forbidden: super_admin required" }), {
        status: 403,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const body = (await req.json()) as Partial<ProvisionTenantBody>;
    if (!body.tenantName || !body.tenantSlug || !body.storeName || !body.storeCode || !body.adminUserId) {
      return new Response(JSON.stringify({ success: false, error: "Missing required fields" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const { data: tenant, error: tenantError } = await supabase
      .from("platform_tenants")
      .insert({
        name: body.tenantName.trim(),
        slug: body.tenantSlug.trim().toLowerCase()
      })
      .select("id")
      .single();
    if (tenantError || !tenant?.id) {
      return new Response(JSON.stringify({ success: false, error: tenantError?.message || "Tenant create failed" }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const { data: store, error: storeError } = await supabase
      .from("platform_stores")
      .insert({
        tenant_id: tenant.id,
        name: body.storeName.trim(),
        code: body.storeCode.trim().toUpperCase()
      })
      .select("id")
      .single();
    if (storeError || !store?.id) {
      return new Response(JSON.stringify({ success: false, error: storeError?.message || "Store create failed" }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const { error: membershipError } = await supabase.from("platform_memberships").insert({
      tenant_id: tenant.id,
      store_id: store.id,
      user_id: body.adminUserId,
      role: "tenant_admin",
      is_active: true
    });
    if (membershipError) {
      return new Response(JSON.stringify({ success: false, error: membershipError.message }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const defaultModules = ["orders", "kitchen", "tables", "offers", "customers", "analytics", "settings"];
    const { error: entitlementError } = await supabase.from("platform_entitlements").insert(
      defaultModules.map((moduleKey) => ({
        tenant_id: tenant.id,
        module_key: moduleKey,
        is_enabled: true
      }))
    );
    if (entitlementError) {
      return new Response(JSON.stringify({ success: false, error: entitlementError.message }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    await supabase.from("platform_audit_events").insert({
      tenant_id: tenant.id,
      store_id: store.id,
      actor_user_id: callerAuth.user.id,
      action: "tenant.provisioned",
      resource_type: "platform_tenants",
      resource_id: tenant.id,
      metadata: { storeId: store.id, adminUserId: body.adminUserId }
    });

    return new Response(
      JSON.stringify({
        success: true,
        tenantId: tenant.id,
        storeId: store.id
      }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected provisioning error";
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
    });
  }
});
