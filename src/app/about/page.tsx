import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo, Ornament } from "@/components/Brand";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, Card, PageHeader } from "@/components/ui";
import { APP_VERSION } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About Deen",
  description: "Who made Deen, why it exists, what it does and who it serves.",
};
import { AboutClient } from "./AboutClient";

export default function AboutPage() {
  return <AboutClient />;
}
