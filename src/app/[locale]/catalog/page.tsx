import { setRequestLocale, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Catalog } from "@/components/catalog/Catalog";
import { LegacyCategoryRedirect } from "@/components/catalog/LegacyCategoryRedirect";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/openGraph";
import { products, type Product } from "@/lib/data/products";
import { formatPrice } from "@/lib/utils/formatPrice";
import { priceView } from "@/lib/utils/price";

type Props = {
  params: Promise<{ locale: string }>;
};

/** The lowest current price, worked out so the description cannot go stale. */
function priceFrom(items: Product[]): string {
  return formatPrice(Math.min(...items.map((p) => priceView(p).current)));
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Goes through `pageMetadata()` so the page keeps its own canonical rather than
 * inheriting the homepage's, and keeps the share image rather than dropping it —
 * Next replaces the parent `openGraph` wholesale instead of merging into it.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });

  return pageMetadata({
    locale,
    path: "/catalog",
    // Not the visible heading: «Колекція» names no product, and this is the page
    // that should rank for «купальники».
    title: t("metaTitle"),
    description: t("metaDescription", {
      swimwearFrom: priceFrom(products.filter((p) => p.category !== "dresses")),
      dressesFrom: priceFrom(products.filter((p) => p.category === "dresses")),
    }),
  });
}

export default async function CatalogPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <Navbar />
      <main className="mt-16 md:mt-14 grow w-full">
        <LegacyCategoryRedirect />
        <Catalog />
      </main>
      <Footer />
    </>
  );
}
