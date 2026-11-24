import { z } from "zod";
import { InfraiClient } from "./infrai_client.ts";

const lineSchema = z.object({
  title: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative()
});

export const orderSchema = z.object({
  orderId: z.string().min(1),
  buyerEmail: z.string().email(),
  buyerName: z.string().min(1),
  sellerName: z.string().min(1),
  lines: z.array(lineSchema).min(1)
});

export type MarketplaceOrder = z.infer<typeof orderSchema>;

function money(value: number): string {
  return value.toFixed(2);
}

export function invoiceHtml(order: MarketplaceOrder): string {
  const total = order.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const rows = order.lines.map((line) => `<tr><td>${line.title}</td><td>${line.quantity}</td><td>${money(line.unitPrice)}</td><td>${money(line.quantity * line.unitPrice)}</td></tr>`).join("");
  return `<main><h1>Invoice ${order.orderId}</h1><p>Seller: ${order.sellerName}</p><p>Buyer: ${order.buyerName}</p><table><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><h2>Total ${money(total)}</h2></main>`;
}

export async function createInvoiceAndNotify(rawOrder: unknown, client: InfraiClient): Promise<{ messageId: string; invoice: { url?: string; pdf?: string } }> {
  const order = orderSchema.parse(rawOrder);
  const invoice = await client.generatePdf(invoiceHtml(order), `invoice:${order.orderId}`);
  const link = invoice.url ?? invoice.pdf ?? "Invoice attached in the marketplace record";
  const email = await client.sendEmail(order.buyerEmail, `Invoice ${order.orderId}`, `<p>Your invoice is ready.</p><p>${link}</p>`, `invoice-email:${order.orderId}`);
  return { messageId: email.message_id, invoice };
}
