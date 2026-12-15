"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { BrandMark, Ornament } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, PageHeader, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { isCloudConfigured, supabase, friendlyAuthError } from "@/lib/supabase";
import { manualSync, signOutCloud, syncOnLogin } from "@/lib/sync";
import { useAppStore, useHydrated } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

type Mode = "signin" | "signup";

export default function AuthPage() {
  const hydrated = useHydrated();
  const toast = useToast();
  const cloud = useAppStore((state) => state.cloud);
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [syncingNow, setSyncingNow] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setError("");
    setInfo("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (mode === "signup" && name.trim().length < 2) {
      setError("Enter the name you would like to see in Deen.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signin") {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        if (data.user) {
          await syncOnLogin(data.user);
          toast.show("Signed in. Your progress is syncing with your account.");
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/` },
        });
        if (signUpError) throw signUpError;
        if (data.session && data.user) {
          await syncOnLogin(data.user);
          toast.show("Account created. Your progress is now syncing.");
        } else {
          setInfo("Account created. Check your inbox for a confirmation link, then sign in here.");
        }
      }
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : "Something went wrong. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const runSync = async () => {
    if (!supabase) return;
    setSyncingNow(true);
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setSyncingNow(false);
      setError("Your session has ended. Sign in again.");
      return;
    }
    const result = await manualSync(data.user);
    setSyncingNow(false);
    toast.show(result.message);
  };

  const signOut = async () => {
    await signOutCloud();
    toast.show("Signed out. This device keeps its local copy.");
  };

  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading account">
        <Skeleton style={{ height: 100, borderRadius: 24, marginBottom: 20 }} />
        <div className="auth-wrap"><Skeleton style={{ height: 420, borderRadius: 24 }} /></div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        icon="user"
        title={cloud.userId ? "Your Deen account" : "Keep your progress across devices"}
        description="Deen works fully without an account. Sign in only if you want your saved items, reading log, prayer log, memorization plans and settings to follow you to another device."
      />

      <div className="auth-wrap">
        {!isCloudConfigured ? (
          <>
            <Card>
              <div className="auth-mark"><BrandMark size={64} /></div>
              <h2 style={{ textAlign: "center" }}>You are using Deen as a guest</h2>
              <p className="small muted" style={{ textAlign: "center", marginTop: 8, lineHeight: 1.75 }}>
                Everything in Deen works on this device without an account. Cloud sync is not connected in this build yet, so sign in is switched off. Your saved items, prayer log, reading progress and settings are stored privately on this device and can be exported from Settings.
              </p>
              <div className="divider" />
              <div className="stack-sm">
                <div className="row"><Icon name="checkCircle" size={17} style={{ color: "var(--brand-2)", flex: "none" }} /><span className="small">Quran, tafsir, adhkar and hadith work offline once saved.</span></div>
                <div className="row"><Icon name="checkCircle" size={17} style={{ color: "var(--brand-2)", flex: "none" }} /><span className="small">No ads, no tracking and no data leaves your device.</span></div>
                <div className="row"><Icon name="checkCircle" size={17} style={{ color: "var(--brand-2)", flex: "none" }} /><span className="small">Export a backup file at any time from Settings.</span></div>
              </div>
              <div className="row-wrap" style={{ justifyContent: "center", marginTop: 18 }}>
                <Link href="/settings/" className="btn btn-primary btn-sm"><Icon name="shield" size={15} /> Open your data settings</Link>
                <Link href="/download/" className="btn btn-secondary btn-sm"><Icon name="download" size={15} /> Get the Android app</Link>
              </div>
            </Card>
            <p className="tiny muted" style={{ textAlign: "center", marginTop: 14 }}>
              For the site owner: add <span className="mono">NEXT_PUBLIC_SUPABASE_URL</span> and <span className="mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</span> to the build environment, run the SQL in <span className="mono">supabase/schema.sql</span>, then rebuild. Sign in and sync will then appear here automatically.
            </p>
          </>
        ) : cloud.userId ? (
          <Card>
            <div className="auth-mark"><BrandMark size={62} /></div>
            <div style={{ textAlign: "center", marginBottom: 14 }}>
              <h2>{cloud.name || "Account"}</h2>
              <p className="small muted">{cloud.email}</p>
              <div className="row-wrap" style={{ justifyContent: "center", marginTop: 10 }}>
                <Badge tone={cloud.role === "admin" ? "gold" : "green"} icon="shield">{cloud.role === "admin" ? "Administrator" : "Synced account"}</Badge>
                <Badge tone={cloud.syncStatus === "error" ? "rose" : "green"} icon="cloud">
                  {cloud.syncStatus === "syncing" ? "Syncing now" : cloud.syncStatus === "error" ? "Sync needs attention" : "Sync active"}
                </Badge>
                <Badge icon="clock">Last sync {timeAgo(cloud.lastSyncAt)}</Badge>
              </div>
            </div>
            {cloud.syncError ? <div className="notice rose" style={{ marginBottom: 12 }}><Icon name="alert" /><span><strong>Sync note:</strong> {cloud.syncError} Your data is still safe on this device.</span></div> : null}
            <div className="divider" />
            <div className="stack-sm">
              <div className="row"><Icon name="checkCircle" size={17} style={{ color: "var(--brand-2)", flex: "none" }} /><span className="small">Saved items, folders, reading and prayer logs sync automatically.</span></div>
              <div className="row"><Icon name="checkCircle" size={17} style={{ color: "var(--brand-2)", flex: "none" }} /><span className="small">Memorization plans, notes and settings follow your account.</span></div>
              <div className="row"><Icon name="shield" size={17} style={{ color: "var(--brand-2)", flex: "none" }} /><span className="small">Your account data is private to you under row level security.</span></div>
            </div>
            <div className="row-wrap" style={{ justifyContent: "center", marginTop: 18 }}>
              <Tooltip label="Compare this device with your account and sync">
                <Button variant="primary" icon="refresh" loading={syncingNow} onClick={() => void runSync()}>Sync now</Button>
              </Tooltip>
              {cloud.role === "admin" ? <Link href="/admin/" className="btn btn-gold btn-sm"><Icon name="layers" size={15} /> Open Deen Studio</Link> : null}
              <Button variant="secondary" icon="logout" onClick={() => void signOut()}>Sign out</Button>
            </div>
            <p className="tiny muted" style={{ textAlign: "center", marginTop: 12 }}>Signing out keeps a copy on this device. Your cloud copy stays in your account.</p>
          </Card>
        ) : (
          <Card>
            <div className="auth-mark"><BrandMark size={62} /></div>
            <h2 style={{ textAlign: "center" }}>{mode === "signin" ? "Welcome back" : "Create your account"}</h2>
            <p className="small muted" style={{ textAlign: "center", marginTop: 6 }}>{mode === "signin" ? "Sign in to sync your saved items and progress." : "One account for your saved items, plans and settings."}</p>

            <div className="segmented" role="tablist" aria-label="Account mode" style={{ display: "flex", margin: "16px auto 14px", width: "fit-content" }}>
              <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setError(""); setInfo(""); }}>Sign in</button>
              <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); setInfo(""); }}>Create account</button>
            </div>

            <form onSubmit={submit} className="stack-sm">
              {mode === "signup" ? (
                <label className="field">
                  <span className="label">Your name</span>
                  <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we address you?" autoComplete="name" maxLength={50} />
                </label>
              ) : null}
              <label className="field">
                <span className="label">Email address</span>
                <input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required />
              </label>
              <label className="field">
                <span className="label">Password</span>
                <input className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} />
              </label>
              {error ? <div className="notice rose" role="alert"><Icon name="alert" /><span>{error}</span></div> : null}
              {info ? <div className="notice" role="status"><Icon name="mail" /><span>{info}</span></div> : null}
              <Button type="submit" variant="primary" className="btn-block" loading={busy} style={{ marginTop: 6 }}>{mode === "signin" ? "Sign in" : "Create account"}</Button>
            </form>
            <div className="ornament-divider" style={{ margin: "16px 0" }}><Ornament size={24} /></div>
            <p className="tiny muted" style={{ textAlign: "center" }}>You can keep using Deen as a guest. If you create an account later, your progress on this device is merged with your account on first sign in.</p>
          </Card>
        )}
      </div>
      <Toast message={toast.message} />
    </div>
  );
}
