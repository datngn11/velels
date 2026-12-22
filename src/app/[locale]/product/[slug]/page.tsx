import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ProductView } from "@/components/product/ProductView";
import { getProductBySlug, products } from "@/lib/data/products";
import { localeUrl, absoluteUrl } from "@/lib/config";
import { pageMetadata } from "@/lib/seo/openGraph";
import {
  breadcrumbJsonLd,
  returnPolicyJsonLd,
  serialiseJsonLd,
  shippingDetailsJsonLd,
} from "@/lib/seo/jsonLd";
import { Breadcrumbs, type Crumb } from "@/components/layout/Breadcrumbs";
import { priceView } from "@/lib/utils/price";
import { CATEGORY_KEY, productImageAlt } from "@/lib/utils/productImageAlt";
import { CATEGORY_LABEL_KEY, categoryPath } from "@/lib/data/categories";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

/**
 * Overrides the share image with the product's own first photo, and returns empty
 * metadata for an unknown slug so the page can call `notFound()`.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return {};

  const t = await getTranslations({ locale, namespace: "products" });
  const tMeta = await getTranslations({ locale, namespace: "meta" });
  const productKey = product.slug;
  const productName = t(`${productKey}.name`);
  const tagline = t(`${productKey}.tagline`);

  // A model name is the one word nobody searches, so the title carries the
  // category noun they do type. `titleCategory` replaces it on a Model whose
  // main feature is itself a search phrase, and only if the photos show it.
  const category = t.has(`${productKey}.titleCategory`)
    ? t(`${productKey}.titleCategory`)
    : tMeta(CATEGORY_KEY[product.category]);

  // Comma, not a dash: the layout template already appends " — VELÉLS" and two
  // dashes in one title read as a mistake. Works in both languages.
  const title = `${productName}, ${category}`;

  // The tagline is page copy, so it leads unchanged. The tail names no category
  // because the title already does, and repeating it reads as padding.
  const description = `${tagline} ${tMeta("productDescriptionTail", {
    sizes: `${product.sizes[0]}–${product.sizes[product.sizes.length - 1]}`,
  })}`;

  // No image width/height here: product photos are portrait and vary in size,
  // so no declared pair could be true for all of them. Crawlers read the real
  // dimensions off the file. Declare them once the 1200x630 cards land (post-launch G4).
  return pageMetadata({
    locale,
    path: `/product/${slug}`,
    title,
    description,
    image: absoluteUrl(product.images[0].src),
    imageAlt: productImageAlt(tMeta, {
      name: productName,
      category: product.category,
      color: product.images[0].color,
      shot: product.images[0].shot,
    }),
  });
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const product = getProductBySlug(slug);
  if (!product) notFound();

  const t = await getTranslations({ locale, namespace: "products" });
  const productKey = product.slug;
  const productName = t(`${productKey}.name`);

  const price = priceView(product);

  // JSON-LD structured data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productName,
    // The bare tagline. The snippet tail's facts belong in structured fields
    // here: `availability` already says MadeToOrder, and sizes belong in `size`.
    description: t(`${productKey}.tagline`),
    // Absolute: a bare path in JSON-LD is not resolvable, so these images were
    // invisible to Google despite being listed.
    image: product.images.map((img) => absoluteUrl(img.src)),
    brand: {
      "@type": "Brand",
      name: "VELÉLS",
    },
    offers: {
      "@type": "Offer",
      url: localeUrl(locale, `/product/${slug}`),
      priceCurrency: "UAH",
      // The price on the page, not the list price — otherwise a sale is advertised
      // to visitors and hidden from Google, or the reverse.
      price: price.current.toString(),
      // Nothing is stocked — every garment is sewn after the Order. InStock
      // claimed availability the business cannot back. Google's supported list
      // is narrower than schema.org's and does not include MadeToOrder, so it
      // reports this as an unrecognised value and ignores it. Every accepted
      // alternative would be a false claim.
      availability: "https://schema.org/MadeToOrder",
      hasMerchantReturnPolicy: returnPolicyJsonLd(product.category),
      shippingDetails: shippingDetailsJsonLd(),
    },
  };

  const tCatalog = await getTranslations({ locale, namespace: "catalog" });
  const tMeta = await getTranslations({ locale, namespace: "meta" });
  const tDetail = await getTranslations({ locale, namespace: "productDetail" });

  // One array feeds both the visible trail and the structured data, so they cannot
  // drift apart — Google expects the markup to reflect what a visitor can see.
  const crumbs: Crumb[] = [
    { name: tMeta("siteName"), path: "" },
    {
      name: tCatalog(CATEGORY_LABEL_KEY[product.category]),
      path: categoryPath(locale, product.category),
    },
    { name: productName, path: `/product/${slug}` },
  ];
  const breadcrumbs = breadcrumbJsonLd(locale, crumbs);

  return (
    <>
      <Navbar />
      <div className="mt-20 md:mt-18 w-full max-w-container mx-auto px-margin-mobile md:px-margin-desktop">
        <Breadcrumbs items={crumbs} label={tDetail("breadcrumbLabel")} />
      </div>
      <main className="flex-grow w-full max-w-container mx-auto px-margin-mobile md:px-margin-desktop pt-stack-sm md:pt-stack-md pb-stack-md md:pb-stack-lg flex flex-col md:flex-row gap-gutter md:gap-margin-desktop">
        <ProductView product={product} />
      </main>
      <Footer />

      {/* JSON-LD structured data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serialiseJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serialiseJsonLd(breadcrumbs) }}
      />
    </>
  );
}
