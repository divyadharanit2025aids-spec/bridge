import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const email = "admin@civicbridge.in";
    const password = "Admin@123";

    // Check if user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existing = existingUsers?.users?.find((u: any) => u.email === email);

    if (existing) {
      // Reset password and update profile
      await supabaseAdmin.auth.admin.updateUserById(existing.id, {
        password,
        email_confirm: true,
      });
      await supabaseAdmin
        .from("profiles")
        .update({ role: "admin", full_name: "CivicBridge Admin", city: "Chennai", state: "Tamil Nadu" })
        .eq("id", existing.id);

      return new Response(JSON.stringify({ message: "Admin password reset and role updated", email, password }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Create admin user
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "CivicBridge Admin", role: "admin" },
    });

    if (error) throw error;

    await supabaseAdmin
      .from("profiles")
      .update({ role: "admin", full_name: "CivicBridge Admin", city: "Chennai", state: "Tamil Nadu" })
      .eq("id", data.user.id);

    return new Response(JSON.stringify({ message: "Admin created successfully", email, password }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
