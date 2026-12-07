import { Suspense } from "react";
import ShopCatalog from "@/components/ShopCatalog";
import type { Product, DatabaseProduct } from "@/lib/supabase";
import { createServerClient } from "@/lib/supabase";
import { DEMO_PRODUCTS } from "@/lib/demoProducts";

import { resolveDirectImageUrl } from "@/lib/resolveImageUrl";

// Incremental Static Regeneration: cache page at edge and revalidate every 60 seconds
export const revalidate = 60;

async function getProducts(): Promise<Product[]> {
  try {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: true });

    if (!error && data) {
      if (data.length > 0) {
        return Promise.all(
          (data as DatabaseProduct[]).map(async (item) => {
            let cleanUrl = item.image_url || "";
            if (cleanUrl.includes("ibb.co") && !cleanUrl.includes("i.ibb.co")) {
              cleanUrl = await resolveDirectImageUrl(cleanUrl);
            }
            return {
              id: item.id,
              name: item.name,
              price: `₹${Math.round(item.price / 100).toLocaleString("en-IN")}`,
              price_in_paise: item.price,
              category: item.category,
              image_url: cleanUrl,
              stock: item.stock,
              specs: (item as any).specs,
              description: (item as any).description,
              created_at: item.created_at,
            };
          })
        );
      }
      return [];
    }
  } catch (err) {
    console.error("Failed to load products from database:", err);
  }

  return [];
}

export default async function HomePage() {
  const products = await getProducts();

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Split Hero */}
      <section className="relative overflow-hidden border-b border-[var(--line)] bg-gradient-to-b from-[#F5EFE6]/70 via-[#FAF8F4] to-[#FAF8F4]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-80 h-80 rounded-full bg-[#A64B2A]/[0.06] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 w-72 h-72 rounded-full bg-[#4A6B53]/[0.06] blur-3xl"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-[560px]">
            <span className="inline-block text-[11px] uppercase tracking-[0.18em] text-[var(--accent)] font-medium mb-3">
              Curated Studio Archive
            </span>
            <h1 className="font-serif text-[34px] md:text-[42px] text-[var(--ink)] leading-[1.12] font-normal text-balance">
              Considered things for considered people
            </h1>
          </div>

          <div className="flex flex-col md:items-end gap-3 max-w-[300px]">
            <p className="text-[13px] leading-relaxed text-[var(--muted)] md:text-right">
              Small-batch garments, stoneware, and quiet everyday objects crafted in natural tones.
            </p>
            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4A6B53]" title="Clothing" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#9C6B21]" title="Accessories" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#A64B2A]" title="Home" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#6E4B63]" title="Care" />
            </div>
          </div>
        </div>
      </section>

      {/* Shop Catalog with Instant Filtering & Sorting */}
      <Suspense
        fallback={
          <div className="py-20 text-center text-[var(--muted)] text-[14px]">
            Loading catalog...
          </div>
        }
      >
        <ShopCatalog products={products} />
      </Suspense>
    </div>
  );
}
