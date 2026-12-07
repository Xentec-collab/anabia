"use client";

import { useState, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import { useCartStore } from "@/store/cartStore";

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: "order" | "restock";
  restockProduct?: { id: string; name: string };
  initialNotes?: string;
}

export default function OrderModal({
  isOpen,
  onClose,
  mode = "order",
  restockProduct,
  initialNotes,
}: OrderModalProps) {
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);

  const isRestockMode = mode === "restock";

  const [formData, setFormData] = useState({
    customer_name: "",
    company_name: "",
    phone: "",
    city: "",
    address: "",
    notes: initialNotes || "",
  });

  const [errors, setErrors] = useState<{
    customer_name?: string;
    phone?: string;
    city?: string;
    address?: string;
  }>({});

  const [loading, setLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<{
    orderRef: string;
    whatsappUrl: string | null;
    isRestock: boolean;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLTextAreaElement>(null);

  // Sync initialNotes when modal opens
  useEffect(() => {
    if (isOpen) {
      if (initialNotes) {
        setFormData((prev) => ({ ...prev, notes: initialNotes }));
      }
    }
  }, [isOpen, initialNotes]);

  // Close on escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleEscape);
    }
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Reset errors and confirmation state when modal is closed
  useEffect(() => {
    if (!isOpen) {
      setErrors({});
      setOrderSuccess(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const formattedSubtotal = `₹${subtotal.toLocaleString("en-IN")}`;

  const buildWhatsappUrl = (text: string): string | null => {
    const rawNumber = process.env.NEXT_PUBLIC_CLIENT_WHATSAPP || "";
    const digits = rawNumber.replace(/[^0-9]/g, "");
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: typeof errors = {};

    // 1. Full Name: min 2 chars
    if (!formData.customer_name || formData.customer_name.trim().length < 2) {
      newErrors.customer_name = "Name is required";
    }

    // 2. Phone Number: 10-digit Indian mobile /^[6-9]\d{9}$/
    const cleanedPhone = formData.phone
      .trim()
      .replace(/^(\+91[\s-]?|0)/, "")
      .replace(/[\s-]/g, "");
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(cleanedPhone)) {
      newErrors.phone = "Enter a valid 10-digit Indian mobile number";
    }

    // 3. City / State: min 2 chars
    if (!formData.city || formData.city.trim().length < 2) {
      newErrors.city = "City / State is required";
    }

    // 4. Address: min 10 chars (only required in order mode)
    if (!isRestockMode) {
      if (!formData.address || formData.address.trim().length < 10) {
        newErrors.address = "Please enter a delivery address";
      }
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      if (newErrors.customer_name) {
        nameRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        nameRef.current?.focus();
      } else if (newErrors.phone) {
        phoneRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        phoneRef.current?.focus();
      } else if (newErrors.city) {
        cityRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        cityRef.current?.focus();
      } else if (newErrors.address && !isRestockMode) {
        addressRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        addressRef.current?.focus();
      }
      return;
    }

    setLoading(true);

    try {
      if (isRestockMode) {
        // Restock inquiry submission
        const payload = {
          customer_name: formData.customer_name.trim(),
          phone: cleanedPhone,
          city: formData.city.trim(),
          address: "Restock Inquiry - Address Not Required",
          notes: formData.notes.trim() || undefined,
          items: restockProduct
            ? [
                {
                  id: restockProduct.id,
                  name: restockProduct.name,
                  quantity: 1,
                  price: 0,
                },
              ]
            : [],
          subtotal: 0,
          status: "restock-inquiry",
        };

        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to submit restock inquiry");
        }

        const resData = await res.json().catch(() => ({}));
        const orderRef = resData.orderId || "";

        // WhatsApp message for restock inquiry
        const whatsappMsg = `⚠️ RESTOCK INQUIRY — Princess Anabiya\n${
          orderRef ? `Ref: ${orderRef}\n` : ""
        }Customer: ${formData.customer_name.trim()}\nPhone: ${cleanedPhone}\nCity / State: ${formData.city.trim()}\nProduct: ${
          restockProduct?.name || "Catalog Item"
        }\nNotes: ${formData.notes.trim() || "None"}`;

        const whatsappUrl = buildWhatsappUrl(whatsappMsg);
        if (whatsappUrl) {
          window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        }

        toast.success("Noted! We'll reach out as soon as it's back in stock.");
        setOrderSuccess({
          orderRef,
          whatsappUrl,
          isRestock: true,
        });
      } else {
        // Standard wholesale order submission
        const payload = {
          customer_name: formData.customer_name.trim(),
          company_name: formData.company_name.trim() || undefined,
          phone: cleanedPhone,
          address: formData.address.trim(),
          city: formData.city.trim(),
          notes: formData.notes.trim() || undefined,
          items,
          subtotal,
          status: "new",
        };

        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to place order");
        }

        const resData = await res.json().catch(() => ({}));
        const orderRef = resData.orderId || "";

        // Build WhatsApp message
        const itemsList = items
          .map(
            (item) =>
              `- ${item.name} × ${item.quantity} — ₹${(
                item.price * item.quantity
              ).toLocaleString("en-IN")}`
          )
          .join("\n");

        const message = `*New Order — Princess Anabiya*${
          orderRef ? `\n*Order Ref:* ${orderRef}` : ""
        }\nCustomer: ${formData.customer_name.trim()}\nPhone: ${cleanedPhone}\nCompany: ${
          formData.company_name.trim() || "N/A"
        }\nDelivery Address: ${formData.address.trim()}\nCity / State: ${formData.city.trim()}\n\n*Items:*\n${itemsList}\n\n*Subtotal: ₹${subtotal.toLocaleString(
          "en-IN"
        )}*\n\nNotes: ${formData.notes.trim() || "None"}`;

        const whatsappUrl = buildWhatsappUrl(message);
        if (whatsappUrl) {
          window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        }

        toast.success("Order placed! We'll contact you within 24 hours.");
        clearCart();
        setOrderSuccess({
          orderRef,
          whatsappUrl,
          isRestock: false,
        });
      }
    } catch (error: unknown) {
      console.error("Order placement error:", error);
      const msg =
        error instanceof Error
          ? error.message
          : isRestockMode
          ? "Failed to submit restock inquiry. Please try again."
          : "Failed to place order. Please try again.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-modal-backdrop"
      onClick={handleBackdropClick}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--surface)] border border-[var(--line)] p-8 relative animate-modal-content">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[var(--muted)] hover:text-[var(--ink)] active:scale-95 transition-all p-1 cursor-pointer"
          title="Close"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {orderSuccess ? (
          <div className="py-4 text-center space-y-5">
            <div className="w-11 h-11 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <svg
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <div>
              <h2 className="font-serif text-[24px] text-[var(--ink)]">
                {orderSuccess.isRestock ? "Restock Request Saved" : "Order Confirmed"}
              </h2>
              {orderSuccess.orderRef && (
                <p className="text-[12px] font-mono uppercase tracking-wider text-[var(--accent)] mt-1">
                  Order Ref: {orderSuccess.orderRef}
                </p>
              )}
              <p className="text-[13px] text-[var(--muted)] mt-3 leading-relaxed">
                {orderSuccess.isRestock
                  ? "We've logged your request and will notify you as soon as this piece returns."
                  : "Your order has been received. Tap below to send your order summary directly to us on WhatsApp."}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              {orderSuccess.whatsappUrl && (
                <a
                  href={orderSuccess.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-12 bg-[#1B7F4B] hover:bg-[#15663C] text-white text-[13px] font-medium flex items-center justify-center gap-2 transition-colors rounded-none"
                >
                  <span>Send Order on WhatsApp ↗</span>
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 bg-[var(--ghost)] hover:bg-[var(--line)] text-[var(--ink)] text-[13px] transition-colors cursor-pointer rounded-none"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="font-serif text-[24px] text-[var(--ink)] mb-2">
              {isRestockMode ? "We'll call you when it's back" : "Place your order"}
            </h2>
            {isRestockMode && (
              <p className="text-[13px] text-[var(--muted)] mb-6 leading-relaxed">
                Leave your details and we'll reach out the moment this item is restocked.
              </p>
            )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-1.5 block">
                Full Name *
              </label>
              <input
                ref={nameRef}
                type="text"
                className={`w-full h-12 bg-[var(--surface)] border ${
                  errors.customer_name
                    ? "border-[#C0392B]"
                    : "border-[var(--line)]"
                } px-4 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ink)] rounded-none`}
                value={formData.customer_name}
                onChange={(e) =>
                  setFormData({ ...formData, customer_name: e.target.value })
                }
              />
              {errors.customer_name && (
                <p className="text-[#C0392B] text-[12px] font-sans mt-1.5">
                  {errors.customer_name}
                </p>
              )}
            </div>

            {/* Company Name (only in order mode) */}
            {!isRestockMode && (
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-1.5 block">
                  Company Name
                </label>
                <input
                  type="text"
                  className="w-full h-12 bg-[var(--surface)] border border-[var(--line)] px-4 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ink)] rounded-none"
                  value={formData.company_name}
                  onChange={(e) =>
                    setFormData({ ...formData, company_name: e.target.value })
                  }
                />
              </div>
            )}

            {/* Phone Number */}
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-1.5 block">
                Phone Number *
              </label>
              <input
                ref={phoneRef}
                type="tel"
                placeholder="9876543210"
                className={`w-full h-12 bg-[var(--surface)] border ${
                  errors.phone ? "border-[#C0392B]" : "border-[var(--line)]"
                } px-4 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ink)] rounded-none`}
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
              />
              {errors.phone && (
                <p className="text-[#C0392B] text-[12px] font-sans mt-1.5">
                  {errors.phone}
                </p>
              )}
            </div>

            {/* City / State */}
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-1.5 block">
                City / State *
              </label>
              <input
                ref={cityRef}
                type="text"
                className={`w-full h-12 bg-[var(--surface)] border ${
                  errors.city ? "border-[#C0392B]" : "border-[var(--line)]"
                } px-4 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ink)] rounded-none`}
                value={formData.city}
                onChange={(e) =>
                  setFormData({ ...formData, city: e.target.value })
                }
              />
              {errors.city && (
                <p className="text-[#C0392B] text-[12px] font-sans mt-1.5">
                  {errors.city}
                </p>
              )}
            </div>

            {/* Delivery Address (only in order mode) */}
            {!isRestockMode && (
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-1.5 block">
                  DELIVERY ADDRESS *
                </label>
                <textarea
                  ref={addressRef}
                  rows={3}
                  placeholder="Street, Area, Landmark"
                  className={`w-full bg-[var(--surface)] border ${
                    errors.address ? "border-[#C0392B]" : "border-[var(--line)]"
                  } p-4 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ink)] rounded-none resize-none`}
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                />
                {errors.address && (
                  <p className="text-[#C0392B] text-[12px] font-sans mt-1.5">
                    {errors.address}
                  </p>
                )}
              </div>
            )}

            {/* Notes / Special Instructions */}
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-1.5 block">
                {isRestockMode ? "Special notes" : "Notes / Special instructions"}
              </label>
              <textarea
                rows={isRestockMode ? 2 : 3}
                className="w-full bg-[var(--surface)] border border-[var(--line)] p-4 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ink)] rounded-none resize-none"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
              />
            </div>
          </div>

          {/* Order Summary (Hidden in restock mode) */}
          {!isRestockMode && (
            <div className="border-t border-[var(--line)] pt-6">
              <h3 className="text-[11px] uppercase tracking-wider text-[var(--muted)] mb-4">
                Order Summary
              </h3>
              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-[13px] text-[var(--ink)]"
                  >
                    <div>
                      <span className="font-medium">{item.name}</span>
                      <span className="text-[var(--muted)] ml-2">
                        × {item.quantity}
                      </span>
                    </div>
                    <span>
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-[var(--line)]">
                <span className="text-[14px] font-medium text-[var(--ink)]">
                  Subtotal
                </span>
                <span className="text-[14px] font-medium text-[var(--ink)]">
                  {formattedSubtotal}
                </span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-[var(--accent)] text-[var(--surface)] text-[13px] font-medium hover:bg-black transition-colors disabled:opacity-50 active:scale-[0.98] select-none cursor-pointer"
          >
            {loading
              ? isRestockMode
                ? "Submitting..."
                : "Placing order..."
              : isRestockMode
              ? "Notify Me"
              : "Place Order"}
          </button>
        </form>
          </>
        )}
      </div>
    </div>
  );
}
