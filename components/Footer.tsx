import StoreLocationMap from "@/components/StoreLocationMap";
import { STORE_INFO } from "@/lib/storeConfig";

export default function Footer() {
  return (
    <footer className="w-full bg-[var(--bg)] border-t border-[var(--line)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-[var(--line)]">
          {/* Left: Store Details & GSTIN */}
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--accent)] font-medium">
                Studio &amp; Store
              </span>
            </div>
            <p className="font-serif text-[18px] text-[var(--ink)]">{STORE_INFO.name}</p>
            <p className="text-[13px] text-[var(--muted)] leading-relaxed">
              {STORE_INFO.address}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-[var(--muted)]">
              <span>
                GSTIN: <span className="font-mono text-[var(--ink)]">{STORE_INFO.gstin}</span>
              </span>
              <a
                href={`mailto:${STORE_INFO.email}`}
                className="hover:text-[var(--accent)] transition-colors"
              >
                {STORE_INFO.email}
              </a>
            </div>
          </div>

          {/* Right: Compact Location Minimap */}
          <div className="w-full md:w-[340px] shrink-0">
            <StoreLocationMap compact />
          </div>
        </div>

        <div className="pt-6 text-center">
          <p className="text-[12px] text-[var(--muted)]">
            © {STORE_INFO.name}. Made with care.
          </p>
        </div>
      </div>
    </footer>
  );
}
