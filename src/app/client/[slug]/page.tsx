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
  if (!kit) return { title: "Not Found" };
  return {
    title: `${kit.brand_name} — Official Site`,
    description: kit.tagline,
  };
}

export default async function ClientPage({ params }: PageProps) {
  const { slug } = await params;
  const kit = await getBrandKitBySlug(slug);
  if (!kit) notFound();

  return <LeadSiteView kit={kit} mode="client" />;
}
