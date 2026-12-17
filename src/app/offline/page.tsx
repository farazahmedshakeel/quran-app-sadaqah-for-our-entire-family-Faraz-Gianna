import Link from "next/link";
import { BrandLogo } from "@/components/Brand";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="empty page-enter" style={{ padding: "56px 22px", background: "var(--surface)" }}>
      <BrandLogo size={64} />
      <h1 style={{ fontSize: "2rem" }}>You are offline</h1>
      <p>This page has not been saved on your device yet. Pages you have opened, and the Quran, tafsir, adhkar and hadith files you saved from Settings, still work without internet.</p>
      <p className="tiny muted">To keep the full library offline, open Settings, then Offline content, then Save all content offline while you have a connection.</p>
      <div className="row-wrap" style={{ justifyContent: "center", marginTop: 8 }}>
        <Link href="/" className="btn btn-primary">Open dashboard</Link>
        <Link href="/settings/" className="btn btn-secondary">Offline settings</Link>
      </div>
    </div>
  );
}
