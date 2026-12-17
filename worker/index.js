/**
 * Deen Worker: serves the static export and exposes the small Deen Studio API.
 *
 * Secrets (set with `wrangler secret put`):
 *   ADMIN_KEY              Studio admin passphrase (required for publishing)
 *   GITHUB_TOKEN           Fine grained token with Contents: read/write and Actions: read/write
 *   GITHUB_REPO            For example: owner/repo
 *   GITHUB_BRANCH          Optional, defaults to main
 *   GITHUB_ACTIONS_WORKFLOW Optional, for example deploy.yml (triggered after publishing)
 */

import { DurableObject } from "cloudflare:workers";

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function safeEqual(a, b) {
  const left = new TextEncoder().encode(String(a));
  const right = new TextEncoder().encode(String(b));
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}

function cleanText(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function safeLink(value) {
  const text = cleanText(value, 400);
  if (!text) return "";
  if (text.startsWith("/") && !text.startsWith("//")) return text;
  if (text.startsWith("https://")) return text;
  return "";
}

function normalizeConfig(raw) {
  if (!raw || typeof raw !== "object") return { error: "Config must be an object." };
  const announcement = raw.announcement && typeof raw.announcement === "object" ? raw.announcement : {};
  const updateNotice = raw.updateNotice && typeof raw.updateNotice === "object" ? raw.updateNotice : {};
  const design = raw.design && typeof raw.design === "object" ? raw.design : {};
  const home = raw.home && typeof raw.home === "object" ? raw.home : {};
  const features = raw.features && typeof raw.features === "object" ? raw.features : {};
  const download = raw.download && typeof raw.download === "object" ? raw.download : {};

  const cleanFeatures = {};
  const featureKeys = ["quran", "salah", "adhkar", "hadith", "learn", "tajweed", "memorize", "calendar", "hajj", "library", "quizzes"];
  for (const key of featureKeys) cleanFeatures[key] = features[key] !== false;

  const active = Boolean(announcement.active);
  const text = cleanText(announcement.text, 200);
  const href = safeLink(announcement.href);
  if (active && text.length < 2) return { error: "Announcement text is required when the announcement is on." };

  const version = cleanText(download.version, 24) || "1.0.0";
  if (!/^[0-9A-Za-z._-]+$/.test(version)) return { error: "Version may only contain letters, numbers, dots, dashes and underscores." };
  const noticeActive = Boolean(updateNotice.active);
  const noticeMessage = cleanText(updateNotice.message, 240);
  const noticeVersion = cleanText(updateNotice.version, 24) || version;
  if (!/^[0-9A-Za-z._-]+$/.test(noticeVersion)) return { error: "Update notice version may only contain letters, numbers, dots, dashes and underscores." };
  if (noticeActive && noticeMessage.length < 2) return { error: "Update notification message is required when it is on." };
  const noticeHref = safeLink(updateNotice.href) || "/download/";
  const paletteIds = ["emerald", "midnight", "sand", "rose", "ocean", "custom"];
  const palette = paletteIds.includes(design.palette) ? design.palette : "emerald";
  const hexColor = (value, fallback) => (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim().toLowerCase() : fallback);
  const widgetIds = ["prayer", "routine", "activity", "calendar", "continue", "learning", "library"];
  const orderRaw = Array.isArray(design.homeOrder) ? design.homeOrder : [];
  const homeOrder = [...new Set([...orderRaw.filter((id) => widgetIds.includes(id)), ...widgetIds])];
  const hiddenRaw = Array.isArray(design.homeHidden) ? design.homeHidden : [];
  const homeHidden = [...new Set(hiddenRaw.filter((id) => widgetIds.includes(id)))];
  const radiusRaw = Number(design.radius);
  const radius = Number.isFinite(radiusRaw) ? Math.max(12, Math.min(28, Math.round(radiusRaw))) : 24;
  const logoPresets = ["deen", "crescent", "arch", "book"];
  const rawLogo = typeof design.logo === "string" ? design.logo.trim() : "";
  const logo = logoPresets.includes(rawLogo)
    ? rawLogo
    : rawLogo.length <= 240000 && /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(rawLogo)
      ? rawLogo
      : "deen";
  const brandName = cleanText(design.brandName, 28) || "Deen";
  const brandTagline = cleanText(design.brandTagline, 60) || "Worship, with meaning";
  const releaseDate = /^\d{4}-\d{2}-\d{2}$/.test(String(download.releaseDate || "")) ? String(download.releaseDate) : "";
  const sizeBytes = Math.max(0, Math.min(500 * 1024 * 1024, Math.floor(Number(download.sizeBytes) || 0)));
  const apkUrl = safeLink(download.apkUrl) || `/downloads/deen-${version}.apk`;
  if (!apkUrl.toLowerCase().endsWith(".apk")) return { error: "The APK link must point to an .apk file." };
  const sha256 = cleanText(download.sha256, 64).toLowerCase();
  if (sha256 && !/^[a-f0-9]{64}$/.test(sha256)) return { error: "The SHA-256 fingerprint must be 64 hexadecimal characters, or empty." };
  const notes = Array.isArray(download.notes)
    ? download.notes.map((note) => cleanText(note, 280)).filter(Boolean).slice(0, 10)
    : [];

  const featuredLessonId = cleanText(home.featuredLessonId, 60);
  return {
    config: {
      updatedAt: new Date().toISOString(),
      announcement: {
        active,
        text,
        href: href || "/",
        label: cleanText(announcement.label, 28) || "Open",
      },
      updateNotice: {
        active: noticeActive,
        version: noticeVersion,
        message: noticeMessage,
        href: noticeHref,
      },
      design: {
        palette,
        brand: hexColor(design.brand, "#104a3d"),
        gold: hexColor(design.gold, "#b48336"),
        radius,
        logo,
        brandName,
        brandTagline,
        homeOrder,
        homeHidden,
      },
      home: {
        heroTitle: cleanText(home.heroTitle, 100) || "Your daily deen, in one calm place.",
        heroLine: cleanText(home.heroLine, 160) || "Read, listen and remember, one calm step at a time.",
        primaryCta: cleanText(home.primaryCta, 30) || "Open the Quran",
        secondaryCta: cleanText(home.secondaryCta, 30) || "Today's adhkar",
        featuredLessonId: /^[a-z0-9-]+$/.test(featuredLessonId) ? featuredLessonId : "aqeedah-foundations",
      },
      features: cleanFeatures,
      download: {
        version,
        releaseDate,
        sizeBytes,
        minAndroid: cleanText(download.minAndroid, 80) || "Android 7.0 (API 24) or newer",
        apkUrl,
        sha256,
        notes,
      },
    },
  };
}

function githubHeaders(env, extra = {}) {
  return {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "deen-studio",
    ...extra,
  };
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function publishConfig(env, config, deploy, baseUpdatedAt) {
  const repo = env.GITHUB_REPO;
  const branch = env.GITHUB_BRANCH || "main";
  const path = env.CONFIG_PATH || "public/app-config.json";
  const api = `https://api.github.com/repos/${repo}/contents/${path}`;

  let sha;
  let currentUpdatedAt = null;
  const current = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers: githubHeaders(env) });
  if (current.ok) {
    const existing = await current.json();
    sha = existing.sha;
    if (existing.content) {
      try {
        currentUpdatedAt = JSON.parse(atob(existing.content.replace(/\n/g, ""))).updatedAt || null;
      } catch {
        currentUpdatedAt = null;
      }
    }
  } else if (current.status !== 404) {
    const detail = await current.text();
    return { status: 502, body: { error: `GitHub refused the config lookup (${current.status}). Check the token and repository settings.`, detail: detail.slice(0, 300) } };
  }
  if (baseUpdatedAt && currentUpdatedAt && baseUpdatedAt !== currentUpdatedAt) {
    return { status: 409, body: { error: "These settings changed somewhere else, for example in another Studio tab. Reload Studio to get the newest settings, then publish again.", stale: true, currentUpdatedAt } };
  }

  const content = `${JSON.stringify(config, null, 2)}\n`;
  const put = await fetch(api, {
    method: "PUT",
    headers: githubHeaders(env, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      message: `chore(studio): publish app config ${config.updatedAt}`,
      content: toBase64(content),
      branch,
      ...(sha ? { sha } : {}),
      committer: { name: "Deen Studio", email: "deen-studio@users.noreply.github.com" },
    }),
  });
  if (!put.ok) {
    const detail = await put.text();
    return { status: 502, body: { error: `GitHub could not save the config (${put.status}). Check that the token can write to ${repo}.`, detail: detail.slice(0, 300) } };
  }
  const saved = await put.json();
  const result = {
    ok: true,
    updatedAt: config.updatedAt,
    commit: saved.commit?.sha || null,
    commitUrl: saved.commit?.html_url || null,
    deployTriggered: false,
    deployNote: "The commit is saved. The deploy workflow starts automatically when it is connected to this branch.",
  };

  if (deploy && env.GITHUB_ACTIONS_WORKFLOW) {
    const dispatch = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${encodeURIComponent(env.GITHUB_ACTIONS_WORKFLOW)}/dispatches`, {
      method: "POST",
      headers: githubHeaders(env, { "Content-Type": "application/json" }),
      body: JSON.stringify({ ref: branch }),
    });
    if (dispatch.ok || dispatch.status === 204) {
      result.deployTriggered = true;
      result.deployNote = `Deploy workflow "${env.GITHUB_ACTIONS_WORKFLOW}" started on ${branch}. Live updates usually finish in two to four minutes.`;
    } else {
      result.deployNote = `Config saved, but the deploy workflow could not be started (${dispatch.status}). The push itself may still trigger it if the workflow listens for pushes.`;
    }
  }
  return { status: 200, body: result };
}

/** Holds live announcement connections and pushes each new announcement to every online user. */
export class AnnouncementRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.clients = new Set();
    this.pingTimer = null;
  }

  removeClient(client) {
    this.clients.delete(client);
    try {
      client.writer.close();
    } catch {
      /* stream already closed */
    }
    if (this.clients.size === 0 && this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  startPing() {
    if (this.pingTimer) return;
    this.pingTimer = setInterval(() => {
      for (const client of [...this.clients]) {
        client.writer.write(": keep-alive\n\n").catch(() => this.removeClient(client));
      }
    }, 20000);
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/publish" && request.method === "POST") {
      let data;
      try {
        data = await request.json();
      } catch {
        return json({ error: "Invalid JSON." }, 400);
      }
      const latest = {
        id: cleanText(data?.id, 64) || String(Date.now()),
        active: Boolean(data?.active),
        text: cleanText(data?.text, 200),
        href: safeLink(data?.href),
        label: cleanText(data?.label, 28) || "Open",
      };
      await this.ctx.storage.put("latest", latest);
      const frame = `event: announcement\ndata: ${JSON.stringify(latest)}\n\n`;
      for (const client of [...this.clients]) {
        try {
          await client.writer.write(frame);
        } catch {
          this.removeClient(client);
        }
      }
      return json({ ok: true, clients: this.clients.size });
    }

    if (url.pathname === "/latest" && request.method === "GET") {
      const latest = (await this.ctx.storage.get("latest")) || null;
      return json({ announcement: latest });
    }

    if (url.pathname === "/connect" && request.method === "GET") {
      const encoder = new TextEncoder();
      const { readable, writable } = new TransformStream();
      const writer = writable.getWriter();
      const client = { writer };
      this.clients.add(client);
      this.startPing();
      void (async () => {
        try {
          const latest = await this.ctx.storage.get("latest");
          if (latest) {
            await writer.write(encoder.encode(`event: announcement\ndata: ${JSON.stringify(latest)}\n\n`));
          } else {
            await writer.write(encoder.encode(": connected\n\n"));
          }
        } catch {
          this.removeClient(client);
        }
      })();
      return new Response(readable, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "Connection": "keep-alive",
          "Access-Control-Allow-Origin": "*",
          "X-Accel-Buffering": "no",
        },
      });
    }

    return json({ error: "Not found." }, 404);
  }
}

async function broadcastAnnouncement(env, config) {
  if (!env.REALTIME) return { ok: false, reason: "Realtime binding is not available." };
  try {
    const stub = env.REALTIME.get(env.REALTIME.idFromName("deen-announcements"));
    const announcement = config.announcement || {};
    const response = await stub.fetch("https://realtime/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: config.updatedAt,
        active: Boolean(announcement.active),
        text: announcement.text || "",
        href: announcement.href || "",
        label: announcement.label || "Open",
      }),
    });
    return response.ok ? await response.json() : { ok: false, reason: `Realtime returned ${response.status}.` };
  } catch {
    return { ok: false, reason: "Realtime broadcast failed." };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/config" && (request.method === "GET" || request.method === "HEAD")) {
      if (!env.ASSETS) return json({ error: "Config is not available." }, 503);
      const response = await env.ASSETS.fetch(new Request(new URL("/app-config.json", url.origin).toString()));
      const text = await response.text();
      return new Response(request.method === "HEAD" ? null : text, {
        status: response.ok ? 200 : 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        },
      });
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true, studio: Boolean(env.ADMIN_KEY), github: Boolean(env.GITHUB_TOKEN && env.GITHUB_REPO), workflow: Boolean(env.GITHUB_ACTIONS_WORKFLOW), realtime: Boolean(env.REALTIME) });
    }

    if (url.pathname === "/api/realtime" && request.method === "GET") {
      if (!env.REALTIME) return json({ error: "Realtime announcements are not available." }, 503);
      const stub = env.REALTIME.get(env.REALTIME.idFromName("deen-announcements"));
      const target = new URL("/connect", "https://realtime");
      return stub.fetch(new Request(target, request));
    }

    if (url.pathname === "/api/announcement" && request.method === "GET") {
      if (!env.REALTIME) return json({ announcement: null }, 200);
      const stub = env.REALTIME.get(env.REALTIME.idFromName("deen-announcements"));
      const response = await stub.fetch("https://realtime/latest");
      return new Response(await response.text(), {
        status: response.ok ? 200 : 502,
        headers: { ...JSON_HEADERS, "Access-Control-Allow-Origin": "*" },
      });
    }

    if (url.pathname === "/api/admin/verify") {
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      if (!env.ADMIN_KEY) return json({ error: "Deen Studio is not switched on. Add the ADMIN_KEY secret to the Worker first." }, 503);
      const header = request.headers.get("Authorization") || "";
      const token = header.replace(/^Bearer\s+/i, "").trim();
      if (!token || !safeEqual(token, env.ADMIN_KEY)) return json({ error: "The admin password is not correct." }, 401);
      return json({ ok: true });
    }

    if (url.pathname === "/api/admin/android-release") {
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      if (!env.ADMIN_KEY) return json({ error: "Studio is not switched on. Add the ADMIN_KEY secret to the Worker first." }, 503);
      const header = request.headers.get("Authorization") || "";
      const token = header.replace(/^Bearer\s+/i, "").trim();
      if (!token || !safeEqual(token, env.ADMIN_KEY)) return json({ error: "The admin key is not correct." }, 401);
      if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: "GitHub is not connected. Add GITHUB_TOKEN and GITHUB_REPO as Worker secrets." }, 503);
      if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPO)) return json({ error: "GITHUB_REPO must look like owner/repo." }, 503);
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "The request body is not valid JSON." }, 400);
      }
      const version = cleanText(body?.version, 24);
      if (!/^[0-9A-Za-z._-]+$/.test(version)) return json({ error: "Version may only contain letters, numbers, dots, dashes and underscores." }, 400);
      const notes = cleanText(body?.notes, 2000);
      const notifyMessage = cleanText(body?.notifyMessage, 240);
      const workflow = env.GITHUB_ANDROID_WORKFLOW || "android-release.yml";
      const branch = env.GITHUB_BRANCH || "main";
      const dispatch = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`, {
        method: "POST",
        headers: githubHeaders(env, { "Content-Type": "application/json" }),
        body: JSON.stringify({ ref: branch, inputs: { version, notes, notify_message: notifyMessage } }),
      });
      if (!dispatch.ok && dispatch.status !== 204) {
        const detail = await dispatch.text();
        return json({ error: `GitHub could not start the Android build (${dispatch.status}). Check that the workflow exists and the token can run workflows.`, detail: detail.slice(0, 300) }, 502);
      }
      return json({ ok: true, message: `Android build ${version} started on GitHub Actions. It usually takes 6 to 10 minutes. The download page and update notice go live after the deploy finishes.` });
    }

    if (url.pathname === "/api/admin/publish" || url.pathname === "/api/admin/deploy") {
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      if (!env.ADMIN_KEY) return json({ error: "Studio publishing is not switched on. Add the ADMIN_KEY secret to the Worker first." }, 503);
      const header = request.headers.get("Authorization") || "";
      const token = header.replace(/^Bearer\s+/i, "").trim();
      if (!token || !safeEqual(token, env.ADMIN_KEY)) return json({ error: "The admin key is not correct." }, 401);
      if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: "GitHub publishing is not connected. Add GITHUB_TOKEN and GITHUB_REPO as Worker secrets." }, 503);
      if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPO)) return json({ error: "GITHUB_REPO must look like owner/repo." }, 503);

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "The request body is not valid JSON." }, 400);
      }

      if (url.pathname === "/api/admin/publish") {
        const normalized = normalizeConfig(body?.config);
        if (normalized.error) return json({ error: normalized.error }, 400);
        const result = await publishConfig(env, normalized.config, body?.deploy !== false, cleanText(body?.baseUpdatedAt, 64));
        if (result.status === 200) result.body.realtime = await broadcastAnnouncement(env, normalized.config);
        return json(result.body, result.status);
      }

      if (!env.GITHUB_ACTIONS_WORKFLOW) return json({ error: "No deploy workflow is configured on the Worker. Set GITHUB_ACTIONS_WORKFLOW, for example deploy.yml." }, 503);
      const branch = env.GITHUB_BRANCH || "main";
      const dispatch = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${encodeURIComponent(env.GITHUB_ACTIONS_WORKFLOW)}/dispatches`, {
        method: "POST",
        headers: githubHeaders(env, { "Content-Type": "application/json" }),
        body: JSON.stringify({ ref: branch }),
      });
      if (!dispatch.ok && dispatch.status !== 204) return json({ error: `GitHub could not start the deploy workflow (${dispatch.status}).` }, 502);
      return json({ ok: true, deployTriggered: true, deployNote: `Deploy workflow started on ${branch}. Live updates usually finish in two to four minutes.` });
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Not found." }, 404);
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not found", { status: 404 });
  },
};
