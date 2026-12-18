import { STORE_INFO } from "@/lib/storeConfig";

interface StoreLocationMapProps {
  compact?: boolean;
}

/**
 * Minimalist embedded Google Maps minimap for the store location.
 */
export default function StoreLocationMap({ compact = false }: StoreLocationMapProps) {
  return (
    <div className="w-full border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
      <div
        className={`relative w-full bg-[var(--ghost)] ${
          compact ? "h-[160px]" : "h-[240px]"
        }`}
      >
        <iframe
          src={STORE_INFO.mapsEmbedUrl}
          title={`${STORE_INFO.name} Store Location`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="w-full h-full border-0 block"
        />
      </div>
      <div className="px-3.5 py-2.5 border-t border-[var(--line)] flex items-center justify-between gap-3 bg-[var(--surface)]">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[var(--muted)] truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
          <span className="truncate">{STORE_INFO.address}</span>
        </span>
        <a
          href={STORE_INFO.mapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] uppercase tracking-wider text-[var(--accent)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 font-medium"
        >
          Directions ↗
        </a>
      </div>
    </div>
  );
}
