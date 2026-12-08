import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LeadSiteView } from "@/components/LeadSiteView";
import { getBrandKitBySlug } from "@/lib/brandkits";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const kit = await getBrandKitBySlug(slug);
  if (!kit) {
    return { title: "Preview Not Found", robots: { index: false, follow: false } };
  }
  return {
    title: `${kit.brand_name} — Live Booking & Media Preview`,
    description: kit.tagline,
    robots: { index: false, follow: false },
  };
}

export default async function PreviewPage({ params }: PageProps) {
  const { slug } = await params;
  const kit = await getBrandKitBySlug(slug);
  if (!kit) notFound();

  return <LeadSiteView kit={kit} mode="preview" />;
}
