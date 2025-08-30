// supabase/functions/verify-otp/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
)

serve(async (req) => {
  const { email, otp } = await req.json()

  const { data } = await supabase
    .from("password_reset_otps")
    .select("*")
    .eq("email", email)
    .eq("otp", otp)
    .eq("used", false)
    .maybeSingle()

  if (!data) {
    return new Response(JSON.stringify({ success: false, error: "Invalid OTP" }), { status: 400 })
  }

  if (new Date(data.expires_at) < new Date()) {
    return new Response(JSON.stringify({ success: false, error: "OTP expired" }), { status: 400 })
  }

  await supabase.from("password_reset_otps").update({ used: true }).eq("id", data.id)

  return new Response(JSON.stringify({ success: true }), { status: 200 })
})
