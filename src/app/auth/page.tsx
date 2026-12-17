"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AuthPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/about/");
  }, [router]);
  return (
    <div className="loading-block" role="status" aria-label="Opening About Deen">
      <span className="spinner" />
      <span>Deen has no accounts. Opening About Deen.</span>
    </div>
  );
}
