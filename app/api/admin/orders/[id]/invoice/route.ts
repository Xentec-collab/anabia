import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { createServerClient } from "@/lib/supabase";
import { generateOrderPdf, type OrderPdfItem } from "@/lib/generateOrderPdf";

interface RouteProps {
  params: Promise<{ id: string }>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request: NextRequest, { params }: RouteProps) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!(await verifyAdminSession(session))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "Invalid order ID format" }, { status: 400 });
    }

    const supabase = createServerClient();
    const { data: order, error } = await supabase
      .from("orders")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching order for PDF invoice:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const orderRef = `ANB-${String(order.id).slice(0, 8).toUpperCase()}`;
    const orderDate = new Date(order.created_at).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const items: OrderPdfItem[] = Array.isArray(order.items)
      ? order.items.map((item: Record<string, unknown>) => ({
          id: String(item.id ?? ""),
          name: String(item.name ?? "Item"),
          quantity: Number(item.quantity) || 1,
          price: Number(item.price) || 0,
          specs: item.specs ? String(item.specs) : undefined,
          category: item.category ? String(item.category) : undefined,
        }))
      : [];

    const pdfBuffer = await generateOrderPdf({
      orderId: orderRef,
      orderDate,
      customerName: String(order.customer_name || "Customer"),
      companyName: order.company_name ? String(order.company_name) : undefined,
      phone: String(order.phone || ""),
      address: order.address ? String(order.address) : undefined,
      city: String(order.city || ""),
      notes: order.notes ? String(order.notes) : undefined,
      items,
      subtotal: Number(order.subtotal) || 0,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${orderRef}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: unknown) {
    console.error("Invoice PDF generation error:", error);
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
