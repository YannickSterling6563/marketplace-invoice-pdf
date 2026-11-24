import { InfraiClient } from "./infrai_client.ts";
import { createInvoiceAndNotify } from "./invoice_service.ts";

const key = process.env.INFRAI_API_KEY;
if (!key) {
  throw new Error("Set INFRAI_API_KEY before running the demo");
}
const recipient = process.env.INVOICE_RECIPIENT;
if (!recipient) {
  throw new Error("Set INVOICE_RECIPIENT before running the demo");
}

const order = {
  orderId: "MK-1042",
  buyerEmail: recipient,
  buyerName: "Mina Chen",
  sellerName: "North Shore Prints",
  lines: [{ title: "Studio poster", quantity: 2, unitPrice: 24 }]
};

const result = await createInvoiceAndNotify(order, new InfraiClient(key));
console.log(JSON.stringify({ orderId: order.orderId, messageId: result.messageId, invoice: result.invoice }, null, 2));
