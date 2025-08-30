// supabase/functions/send-otp/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")! // service role
)

serve(async (req) => {
  const { email } = await req.json()
  const otp = Math.floor(100000 + Math.random() * 900000).toString()
  const expires = new Date(Date.now() + 5 * 60 * 1000).toISOString()

  // store OTP
  await supabase.from("password_reset_otps").insert({
    email,
    otp,
    expires_at: expires,
  })

  // 📩 send OTP email using Supabase template
  await supabase.functions.invoke("send-email", {
    body: {
      to: email,
      subject: "Your OTP Code",
      text: `Your OTP code is ${otp}. It expires in 5 minutes.`,
    },
  })

  return new Response(JSON.stringify({ success: true }), { status: 200 })
})
