"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { Product } from "@/lib/supabase";
import ProductGrid, { type SortOption } from "./ProductGrid";

interface ShopCatalogProps {
  products: Product[];
}

export default function ShopCatalog({ products }: ShopCatalogProps) {
  const searchParams = useSearchParams();
  const initialSort = (searchParams.get("sort") as SortOption) || "default";

  const [activeSort, setActiveSort] = useState<SortOption>(initialSort);

  // Sync sort state if user navigates via browser back/forward
  useEffect(() => {
    const s = (searchParams.get("sort") as SortOption) || "default";
    setActiveSort(s);
  }, [searchParams]);

  const handleSortChange = (sort: SortOption) => {
    setActiveSort(sort);
    // Shallow URL update without triggering Next.js server component re-renders
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (sort === "default") {
        url.searchParams.delete("sort");
      } else {
        url.searchParams.set("sort", sort);
      }
      window.history.replaceState(null, "", url.toString());
    }
  };

  return (
    <ProductGrid
      products={products}
      activeSort={activeSort}
      onSelectSort={handleSortChange}
    />
  );
}
