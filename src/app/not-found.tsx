import Link from "next/link";
import { BrandMark, Ornament } from "@/components/Brand";

export default function NotFound() {
  return (
    <div className="empty page-enter" style={{ padding: "64px 22px", background: "var(--surface)" }}>
      <BrandMark size={64} />
      <Ornament size={30} />
      <h1 style={{ fontSize: "2rem" }}>This page is not here</h1>
      <p>The address may have changed, or the page has not been built yet. Go back to your dashboard and continue from there.</p>
      <Link href="/" className="btn btn-primary" style={{ marginTop: 8 }}>Back to dashboard</Link>
    </div>
  );
}
