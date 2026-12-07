"use client";

import { useState, useMemo } from "react";
import type { Product } from "@/lib/supabase";
import ProductCard from "./ProductCard";

export type SortOption = "default" | "price-asc" | "price-desc" | "newest" | "name-az";

export const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: "Featured", value: "default" },
  { label: "Price: Low → High", value: "price-asc" },
  { label: "Price: High → Low", value: "price-desc" },
  { label: "Newest", value: "newest" },
  { label: "Name A–Z", value: "name-az" },
];

interface ProductGridProps {
  products: Product[];
  activeSort?: SortOption;
  onSelectSort?: (sort: SortOption) => void;
  pageSize?: number;
}

function parsePrice(price: string | number): number {
  if (typeof price === "number") return price;
  return parseInt(price.replace(/[^\d]/g, ""), 10) || 0;
}

export default function ProductGrid({
  products,
  activeSort = "default",
  onSelectSort,
  pageSize = 6,
}: ProductGridProps) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [prevSort, setPrevSort] = useState(activeSort);

  // Reset pagination cleanly when sort changes
  if (prevSort !== activeSort) {
    setPrevSort(activeSort);
    setVisibleCount(pageSize);
  }

  const processedProducts = useMemo(() => {
    const sorted = [...products];
    switch (activeSort) {
      case "price-asc":
        sorted.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
        break;
      case "price-desc":
        sorted.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
        break;
      case "newest":
        sorted.sort((a, b) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateB - dateA;
        });
        break;
      case "name-az":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }

    return sorted;
  }, [products, activeSort]);

  if (processedProducts.length === 0) {
    return (
      <div className="py-20 text-center text-[var(--muted)] text-[14px]">
        No products available right now.
      </div>
    );
  }

  const visibleProducts = processedProducts.slice(0, visibleCount);
  const hasMore = visibleCount < processedProducts.length;

  return (
    <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-24">
      {/* Inline Piece Count & Minimal Sort Selector */}
      <div className="mb-10 pb-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
        <span className="inline-flex items-center gap-2 text-[12px] text-[var(--muted)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
          Showing {visibleProducts.length} of {processedProducts.length}{" "}
          {processedProducts.length === 1 ? "piece" : "pieces"}
        </span>

        {onSelectSort && (
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="catalog-sort"
              className="text-[11px] uppercase tracking-wider text-[var(--muted)]"
            >
              Sort
            </label>
            <select
              id="catalog-sort"
              value={activeSort}
              onChange={(e) => onSelectSort(e.target.value as SortOption)}
              className="h-8 px-3 bg-[var(--surface)] border border-[var(--line)] text-[13px] text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] rounded-none cursor-pointer appearance-none pr-8 transition-colors duration-100"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2378716C' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 8px center",
              }}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Spacious 2-Column Gallery Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 lg:gap-x-14 gap-y-14">
        {visibleProducts.map((product, index) => (
          <ProductCard
            key={product.id}
            id={product.id}
            name={product.name}
            price={product.price}
            category={product.category}
            image_url={product.image_url}
            specs={product.specs}
            description={product.description}
            stock={product.stock}
            index={index}
          />
        ))}
      </div>

      {/* Load More Button */}
      {hasMore && (
        <div className="mt-16 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + pageSize)}
            className="px-8 py-3 bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] text-[13px] rounded-none hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors duration-150 cursor-pointer select-none"
          >
            Load more
          </button>
        </div>
      )}
    </section>
  );
}
