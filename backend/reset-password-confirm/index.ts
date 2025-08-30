// reset-password-confirm/index.ts
import { serve } from "std/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://hynejcpugcdaolbyrwhy.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh5bmVqY3B1Z2NkYW9sYnlyd2h5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA3OTM0MjUsImV4cCI6MjA2NjM2OTQyNX0.-EplEXqLP85tDvInIK7iZorMiDw_nQO0L0Ugze2aLNc"

const supabase = createClient(supabaseUrl, supabaseKey);

serve(async (req) => {
  try {
    const { email, otp, newPassword } = await req.json();

    if (!email || !otp || !newPassword) {
      return new Response(JSON.stringify({ success: false, message: "Missing data" }), { status: 400 });
    }

    // Check OTP
    const { data, error } = await supabase
      .from("password_reset_otps")
      .select("*")
      .eq("email", email)
      .eq("otp", otp)
      .single();

    if (error || !data) {
      return new Response(JSON.stringify({ success: false, message: "Invalid OTP" }), { status: 400 });
    }

    if (new Date(data.expires_at) < new Date()) {
      return new Response(JSON.stringify({ success: false, message: "OTP expired" }), { status: 400 });
    }

    // Update user password
    const { error: updateError } = await supabase.auth.admin.updateUserByEmail(email, { password: newPassword });
    if (updateError) {
      return new Response(JSON.stringify({ success: false, message: updateError.message }), { status: 500 });
    }

    // Delete OTP after success
    await supabase.from("password_reset_otps").delete().eq("id", data.id);

    return new Response(JSON.stringify({ success: true, message: "Password updated successfully" }));
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ success: false, message: "Failed to reset password" }), { status: 500 });
  }
});
