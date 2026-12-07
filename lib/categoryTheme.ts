export interface CategoryThemeStyle {
  dot: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
  activeUnderline: string;
}

const DEFAULT_THEME: CategoryThemeStyle = {
  dot: "bg-[#1C1917]",
  pillBg: "bg-[#F2EDE5]",
  pillText: "text-[#1C1917]",
  pillBorder: "border-[#E7E2DA]",
  activeUnderline: "border-[#1C1917]",
};

export const CATEGORY_THEMES: Record<string, CategoryThemeStyle> = {
  all: {
    dot: "bg-[#1C1917]",
    pillBg: "bg-[#F2EDE5]",
    pillText: "text-[#1C1917]",
    pillBorder: "border-[#D6CFC3]",
    activeUnderline: "border-[#1C1917]",
  },
  clothing: {
    dot: "bg-[#4A6B53]",
    pillBg: "bg-[#EBF2ED]",
    pillText: "text-[#2E4A36]",
    pillBorder: "border-[#CFE0D4]",
    activeUnderline: "border-[#4A6B53]",
  },
  accessories: {
    dot: "bg-[#9C6B21]",
    pillBg: "bg-[#F9F1E1]",
    pillText: "text-[#704A12]",
    pillBorder: "border-[#EEDDBB]",
    activeUnderline: "border-[#9C6B21]",
  },
  home: {
    dot: "bg-[#A64B2A]",
    pillBg: "bg-[#F8EBE6]",
    pillText: "text-[#82361B]",
    pillBorder: "border-[#EAD0C6]",
    activeUnderline: "border-[#A64B2A]",
  },
  care: {
    dot: "bg-[#6E4B63]",
    pillBg: "bg-[#F3ECF1]",
    pillText: "text-[#513448]",
    pillBorder: "border-[#E2D2DD]",
    activeUnderline: "border-[#6E4B63]",
  },
};

export function getCategoryTheme(category?: string | null): CategoryThemeStyle {
  if (!category) return DEFAULT_THEME;
  return CATEGORY_THEMES[category.toLowerCase()] ?? DEFAULT_THEME;
}

// 1x1 SVG with #F2EDE5 solid color base64 encoded for instant blurDataURL
export const SOLID_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxIDEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNGMkVERTUiLz48L3N2Zz4=";
