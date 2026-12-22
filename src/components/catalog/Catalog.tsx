import { Fragment } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { products, type ProductCategory } from "@/lib/data/products";
import { CATEGORIES, CATEGORY_LABEL_KEY, categoryPath } from "@/lib/data/categories";
import { ProductCard } from "@/components/product/ProductCard";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

type FilterTab = "all" | ProductCategory;

/**
 * The collection page: heading, category tabs, product grid. Without a
 * `category` it is the whole catalogue at `/catalog`; each category has its own
 * prerendered page, and the tabs are links between them. A server component, so
 * the product list stays out of the browser's JavaScript.
 */
export function Catalog({ category }: { category?: ProductCategory }) {
  const t = useTranslations("catalog");
  const tPages = useTranslations("categoryPages");
  const locale = useLocale();
  const activeFilter: FilterTab = category ?? "all";

  const filteredProducts =
    activeFilter === "all"
      ? products
      : products.filter((p) => p.category === activeFilter);

  const filterTabs: { id: FilterTab; label: string; href: string }[] = [
    { id: "all", label: t("all"), href: "/catalog" },
    ...CATEGORIES.map((c) => ({
      id: c,
      label: t(CATEGORY_LABEL_KEY[c]),
      href: categoryPath(locale, c),
    })),
  ];

  return (
    <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop pt-6 md:pt-stack-md pb-stack-lg">
      {/* Header Section */}
      <section className="mb-8 md:mb-stack-lg flex flex-col items-center text-center">
        <h1 className="font-serif text-3xl md:text-5xl text-primary text-center text-balance mb-6 md:mb-8 tracking-tight">
          {/* The full name, not the tab label: Google quotes the heading. */}
          {category ? tPages(`${category}.title`) : t("title")}
        </h1>

        {/* Filters (Mobile horizontal scroll with no-scrollbar) */}
        <div className="w-full overflow-x-auto no-scrollbar py-2 border-b border-outline-variant/30">
          <div className="flex gap-6 min-w-max px-2 justify-center">
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <Fragment key={tab.id}>
                  <Link
                    href={tab.href}
                    scroll={false}
                    aria-current={isActive ? "page" : undefined}
                    className={`text-label-sm uppercase tracking-widest transition-all duration-300 cursor-pointer pb-1 ${
                      isActive
                        ? "text-primary font-semibold border-b border-primary"
                        : "text-secondary hover:text-primary"
                    }`}
                  >
                    {tab.label}
                  </Link>
                  {/* Keeps the labels apart in Google's snippet. A flex row
                      doesn't draw it. */}
                  {" "}
                </Fragment>
              );
            })}
          </div>
        </div>
      </section>

      {/* Mobile-First Product Grid: 2 columns on mobile, 3 on tablet, 4 on desktop */}
      {filteredProducts.length > 0 ? (
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-gutter gap-y-stack-md md:gap-y-stack-lg">
          {filteredProducts.map((product, index) => {
            const delays = ["", "delay-100", "delay-200", "delay-300"] as const;
            const delayClass = delays[index % 4] || "";

            return (
              <ScrollReveal
                key={product.slug}
                animation="reveal-fade-up"
                delay={delayClass}
              >
                <ProductCard
                  as="h2"
                  product={product}
                  // The first row is on screen at once on a phone, where lazy
                  // loading only delays it.
                  eager={index < 2}
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              </ScrollReveal>
            );
          })}
        </section>
      ) : (
        <div className="text-center py-stack-lg text-secondary text-body-md">
          {t("noProducts")}
        </div>
      )}

      {/* The sentence Google can quote under the result. Below the grid, as
          on competitors' pages, so a phone opens on the products. The
          swimsuit intros name each Model: edit them when one joins or leaves. */}
      <p className="mt-stack-md md:mt-stack-lg mx-auto max-w-xs md:max-w-md text-center text-body-sm text-secondary text-balance">
        {category ? tPages(`${category}.intro`) : t("intro")}
      </p>
    </div>
  );
}
