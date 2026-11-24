import assert from "node:assert/strict";
import { invoiceHtml, orderSchema } from "./invoice_service.ts";

const order = {
  orderId: "TEST-7",
  buyerEmail: "reader@example.com",
  buyerName: "Reader",
  sellerName: "Paper Room",
  lines: [{ title: "Zine", quantity: 3, unitPrice: 12.5 }]
};

const parsed = orderSchema.parse(order);
const html = invoiceHtml(parsed);
assert.match(html, /Invoice TEST-7/);
assert.match(html, /Total 37\.50/);
assert.throws(() => orderSchema.parse({ ...order, buyerEmail: "not-an-email" }));
console.log("invoice decision test passed: three zines total 37.50 and invalid buyer email is rejected");
