"use server";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { sendVerificationEmail } from "@/lib/email";

// Update this if CPP uses a different student email domain
const CPP_DOMAINS = ["@cpp.edu"];

function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

type ActionResult = { error: string } | { success: true };

export async function sendVerificationCode(cppEmail: string): Promise<ActionResult> {
  const email = cppEmail.toLowerCase().trim();
  const isValidDomain = CPP_DOMAINS.some((domain) => email.endsWith(domain));
  if (!isValidDomain) {
    return { error: "Must use a CPP email address (@cpp.edu)" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("users")
    .select("id")
    .eq("cpp_email", email)
    .eq("cpp_email_verified", true)
    .neq("id", user.id)
    .maybeSingle();

  if (existing) {
    return { error: "This CPP email is already linked to another account" };
  }

  await admin.from("cpp_verification_codes").delete().eq("user_id", user.id);

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const { error } = await admin.from("cpp_verification_codes").insert({
    user_id: user.id,
    cpp_email: email,
    code,
    expires_at: expiresAt,
  });

  if (error) return { error: "Failed to create verification code" };

  await sendVerificationEmail(email, code);
  return { success: true };
}

export async function verifyCode(code: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const admin = createAdminClient();

  const { data: record } = await admin
    .from("cpp_verification_codes")
    .select("*")
    .eq("user_id", user.id)
    .eq("code", code.trim())
    .gt("expires_at", new Date().toISOString())
    .single();

  if (!record) return { error: "Invalid or expired code" };

  await admin
    .from("users")
    .update({ cpp_email_verified: true, cpp_email: record.cpp_email })
    .eq("id", user.id);

  await admin.from("cpp_verification_codes").delete().eq("user_id", user.id);
  return { success: true };
}
