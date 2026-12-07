"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import type { Product } from "@/lib/supabase";
import { useCartStore } from "@/store/cartStore";
import { getCategoryTheme, SOLID_BLUR_DATA_URL } from "@/lib/categoryTheme";

export interface ProductCardProps {
  id?: string;
  name?: string;
  price?: string | number;
  category?: string;
  image_url?: string;
  specs?: string;
  description?: string;
  stock?: number;
  index?: number;
  product?: Product;
}

export default function ProductCard(props: ProductCardProps) {
  const id = props.id ?? props.product?.id ?? "";
  const name = props.name ?? props.product?.name ?? "";
  const price = props.price ?? props.product?.price ?? 0;
  const category = props.category ?? props.product?.category ?? "";
  const image_url = props.image_url ?? props.product?.image_url ?? "";
  const specs = props.specs ?? props.product?.specs;
  const stock = props.stock ?? props.product?.stock;
  const index = props.index ?? 0;

  const addItem = useCartStore((state) => state.addItem);
  const [added, setAdded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [fallbackDirect, setFallbackDirect] = useState(false);

  const catTheme = getCategoryTheme(category);

  // Directly load images from external CDNs (like Cloudinary, ImgBB) without serverless proxy delay
  const isDirectCdn = Boolean(
    image_url && (image_url.includes("cloudinary.com") || image_url.includes("ibb.co") || image_url.includes("googleusercontent.com"))
  );

  const handleImageError = () => {
    if (!fallbackDirect && !isDirectCdn) {
      // If serverless optimization timed out or failed, retry directly in browser
      setFallbackDirect(true);
    } else {
      // Direct load also failed or URL is invalid
      setImageError(true);
    }
  };

  const numericPrice =
    typeof price === "number"
      ? price
      : parseInt(price.replace(/[^\d]/g, ""), 10) || 0;

  const formattedPrice =
    typeof price === "string"
      ? price
      : `₹${price.toLocaleString("en-IN")}`;

  const isOutOfStock = stock !== undefined && stock <= 0;
  // First product loads eagerly for LCP; rest load lazily to avoid bandwidth starvation
  const isPriority = index === 0;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem(
      {
        id,
        name,
        category,
        price: numericPrice,
        formatted_price: formattedPrice,
        specs,
        image_url,
      },
      1
    );
    setAdded(true);
    toast.success("Added to bag");
    setTimeout(() => setAdded(false), 1000);
  };

  return (
    <article className="flex flex-col group">
      {/* 4:5 Aspect Frame */}
      <div
        className="aspect-[4/5] w-full bg-[var(--ghost)] border border-[var(--line)]/60 overflow-hidden relative flex items-center justify-center rounded-none transition-colors duration-300 group-hover:border-[var(--accent)]/40"
        style={{ position: "relative", aspectRatio: "4/5", width: "100%", overflow: "hidden" }}
      >
        <Link
          href={`/product/${id}`}
          prefetch={false}
          className="absolute inset-0 z-0 block cursor-pointer"
          aria-label={`View ${name}`}
        >
          {imageError || !image_url ? (
            <div className="w-full h-full bg-[var(--ghost)] flex items-center justify-center text-[var(--muted)] text-[12px] select-none">
              <span>Image unavailable</span>
            </div>
          ) : (
            <Image
              src={image_url}
              alt={name}
              fill
              sizes="(max-width: 768px) 100vw, 560px"
              priority={isPriority}
              loading={isPriority ? "eager" : "lazy"}
              placeholder={fallbackDirect ? undefined : "blur"}
              blurDataURL={SOLID_BLUR_DATA_URL}
              unoptimized={isDirectCdn || fallbackDirect}
              onError={handleImageError}
              className="object-cover rounded-none transition-transform duration-500 ease-out group-hover:scale-105"
            />
          )}
        </Link>

        {/* Low Stock Badge */}
        {stock !== undefined && stock > 0 && stock < 5 && (
          <span className="absolute top-3 left-3 z-10 pointer-events-none px-2.5 py-0.5 bg-[#FFFBEB]/95 text-[#92400E] text-[11px] font-medium border border-[#FDE68A]">
            Only {stock} left
          </span>
        )}

        {/* Out of Stock Bottom Pill */}
        {isOutOfStock && (
          <div className="absolute bottom-3 left-0 right-0 z-10 flex justify-center pointer-events-none">
            <span className="px-3 py-1 bg-[#1C1917]/75 backdrop-blur-sm text-white text-[12px] font-normal tracking-wide rounded-full">
              Out of stock
            </span>
          </div>
        )}

        {/* Hover "Add to cart" Action */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleAddToCart}
            className={`absolute bottom-3 left-3 right-3 z-10 py-2.5 text-center text-[13px] border opacity-95 md:opacity-0 md:group-hover:opacity-100 font-normal rounded-none active:scale-[0.98] transition-all duration-150 cursor-pointer select-none ${
              added
                ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                : "bg-[var(--surface)]/95 text-[var(--ink)] border-[var(--line)] hover:bg-[var(--accent)] hover:text-white hover:border-[var(--accent)]"
            }`}
          >
            {added ? "Added to bag" : "Add to cart"}
          </button>
        )}
      </div>

      {/* Spacious Gallery Editorial Card Footer */}
      <Link
        href={`/product/${id}`}
        prefetch={false}
        className="pt-4 pb-1 flex flex-col gap-2 block cursor-pointer"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-[17px] sm:text-[18px] text-[var(--ink)] font-normal truncate group-hover:text-[var(--accent)] transition-colors">
            {name}
          </h2>
          <span className="text-[14px] text-[var(--ink)] font-medium whitespace-nowrap">
            {formattedPrice}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          {category && (
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 border text-[10px] uppercase tracking-wider font-medium ${catTheme.pillBg} ${catTheme.pillText} ${catTheme.pillBorder}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${catTheme.dot}`} />
              {category}
            </span>
          )}
          {specs && (
            <span className="text-[12px] text-[var(--muted)] truncate">
              {specs}
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}
