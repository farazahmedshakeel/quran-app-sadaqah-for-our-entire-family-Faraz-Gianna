"use client";

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isCloudConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  role: "user" | "admin";
  created_at?: string;
  last_seen_at?: string | null;
}

export async function getProfile(user: User): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("profiles").select("id,email,display_name,role,created_at,last_seen_at").eq("id", user.id).maybeSingle();
  if (error) throw error;
  if (data) return data as Profile;
  // A trigger normally creates the profile. If it is missing, create a safe default.
  const fallback = {
    id: user.id,
    email: user.email || null,
    display_name: (user.user_metadata?.display_name as string | undefined) || user.email?.split("@")[0] || "Friend",
    role: "user" as const,
  };
  const { data: inserted, error: insertError } = await supabase.from("profiles").upsert(fallback).select("id,email,display_name,role,created_at,last_seen_at").single();
  if (insertError) throw insertError;
  return inserted as Profile;
}

export function friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login")) return "The email or password is not correct.";
  if (lower.includes("already registered") || lower.includes("already been registered")) return "An account with this email already exists. Sign in instead.";
  if (lower.includes("password should be")) return "Use a password with at least 8 characters.";
  if (lower.includes("rate limit") || lower.includes("too many")) return "Too many attempts. Wait a minute and try again.";
  if (lower.includes("email not confirmed")) return "Check your inbox and confirm your email before signing in.";
  if (lower.includes("fetch") || lower.includes("network")) return "Could not reach the account service. Check your connection.";
  return message;
}
