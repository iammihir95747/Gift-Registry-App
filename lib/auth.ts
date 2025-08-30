// lib/auth.ts
import { supabase } from "./supabase"  // ✅ make sure this points to your supabase.ts

// -----------------------
// Send OTP to user email
// -----------------------
export async function sendOtp(email: string) {
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true // auto-create user if not exists
      }
    });

    if (error) throw error;
    return { success: true, message: "OTP email sent successfully" };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

// -----------------------
// Verify OTP entered by user
// -----------------------
export async function verifyOtp(email: string, token: string) {
  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email" // "email" = OTP, "magiclink" = email link
    });

    if (error) throw error;

    return { success: true, session: data.session };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}
