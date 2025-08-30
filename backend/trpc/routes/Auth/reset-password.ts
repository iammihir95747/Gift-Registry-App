// reset-password.ts
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// Use ENV variables for security
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

serve(async (req: Request) => {
  try {
    const url = new URL(req.url);
    const path = url.pathname;

    const body = await req.json();

    // -----------------------------
    // Step 1: Generate OTP & send email
    // -----------------------------
    if (path.endsWith("/request")) {
      const { email } = body;

      if (!email || !/\S+@\S+\.\S+/.test(email)) {
        return new Response(JSON.stringify({ error: "Invalid email" }), { status: 400 });
      }

      // Check if email exists in profiles
      const { data: user, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", email)
        .single();

      // Always return success to prevent email enumeration
      if (!user || error) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      // Set expiration time (10 min)
      const expires_at = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      // Insert OTP into password_resets table
      await supabase.from("password_resets").insert({
        email,
        otp,
        expires_at,
        used: false,
      });

      // Send OTP email using Supabase SMTP (requires SMTP config)
      await supabase.functions.invoke("send-email", {
        method: "POST",
        body: JSON.stringify({
          to: email,
          subject: "Your Password Reset OTP",
          html: `<p>Your OTP for password reset is <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
        }),
      });

      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    // -----------------------------
    // Step 2: Verify OTP & reset password
    // -----------------------------
    if (path.endsWith("/confirm")) {
      const { email, otp, newPassword } = body;

      if (!email || !otp || !newPassword) {
        return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
      }

      // Find OTP in password_resets
      const { data: otpRecord } = await supabase
        .from("password_resets")
        .select("*")
        .eq("email", email)
        .eq("otp", otp)
        .eq("used", false)
        .gt("expires_at", new Date().toISOString())
        .single();

      if (!otpRecord) {
        return new Response(JSON.stringify({ error: "Invalid or expired OTP" }), { status: 400 });
      }

      // Update user password in Supabase auth
      const { error: updateError } = await supabase.auth.admin.updateUserById(
        otpRecord.id, // ID must match auth.users.id, adjust if necessary
        { password: newPassword }
      );

      if (updateError) {
        return new Response(JSON.stringify({ error: "Failed to update password" }), { status: 500 });
      }

      // Mark OTP as used
      await supabase.from("password_resets").update({ used: true }).eq("id", otpRecord.id);

      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    return new Response(JSON.stringify({ error: "Invalid route" }), { status: 404 });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500 });
  }
});
