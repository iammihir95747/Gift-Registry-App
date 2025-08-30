// reset-password-request/index.ts
import { serve } from "std/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://hynejcpugcdaolbyrwhy.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh5bmVqY3B1Z2NkYW9sYnlyd2h5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA3OTM0MjUsImV4cCI6MjA2NjM2OTQyNX0.-EplEXqLP85tDvInIK7iZorMiDw_nQO0L0Ugze2aLNc"

const supabase = createClient(supabaseUrl, supabaseKey);

serve(async (req) => {
  try {
    const { email } = await req.json();

    if (!email) {
      return new Response(JSON.stringify({ success: false, message: "Email is required" }), { status: 400 });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires_at = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 min expiry

    // Save OTP to table
    await supabase.from("password_reset_otps").insert({ email, otp, expires_at });

    // Send OTP via email using Supabase built-in email (replace with your email provider if needed)
    const { data: user } = await supabase.auth.admin.getUserByEmail(email);
    if (!user) {
      return new Response(JSON.stringify({ success: false, message: "No account found with this email" }), { status: 404 });
    }

    await supabase.auth.admin.sendUserEmail({
      email,
      emailRedirectTo: "",
      templateId: "",
      vars: { otp },
    });

    return new Response(JSON.stringify({ success: true, message: "OTP sent to email" }));
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ success: false, message: "Failed to send OTP" }), { status: 500 });
  }
});
