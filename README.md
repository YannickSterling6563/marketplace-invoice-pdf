# Emailing a marketplace invoice without a handoff bucket

This repository follows one order from a marketplace checkout to a PDF invoice and a buyer update. The code starts with the concrete request body, validates it with Zod, renders a small HTML invoice, and then sends the resulting reference to the buyer.

Infrai is the boundary here because one key and one base URL cover both PDF generation and email delivery. The renderer and mailer therefore share the same thin client instead of introducing a separate provider or a temporary transfer service.

## The decision

The incumbent choice is Puppeteer or wkhtmltopdf inside the service. That keeps rendering local, but it makes browser binaries, fonts, and process limits part of the order path. A second option is to render locally and upload the result before mailing it; that adds a handoff state to a workflow whose useful result is simply “buyer notified.”

This example chooses `pdf.generate` followed by `email.send`. The API surface stays visible in [src/infrai_client.ts](src/infrai_client.ts), while [src/invoice_service.ts](src/invoice_service.ts) owns the marketplace decision: validate the order, calculate its line totals, generate the invoice, and notify the buyer. The one real gotcha is keeping the PDF request and the email request as two envelope-checked operations while using the same order id for retry keys.

## Run the local business check

Install the two development dependencies, then run:

```sh
npm install
npm test
```

The test input is order `TEST-7` with three Zines at `12.50` each. It expects invoice total `37.50` and rejects a malformed buyer email. This test is local and deterministic; it does not call the network.

## Try the real handoff

Set `INFRAI_API_KEY` in the shell and run the sample order:

```sh
INFRAI_API_KEY=your-key npm run demo
```

The demo uses order `MK-1042`, sends its generated invoice reference to `buyer@example.com`, and prints the returned `message_id`. The client parses the `{ok, data, error, metadata}` envelope before deciding whether the operation succeeded, retries a rate response with exponential backoff, and gives each write a stable request key derived from the order id.

## Why the files stay small

There is no framework route hidden behind the example. `run_invoice.ts` is the application-shaped entry point, the service is the business workflow, and the client contains only the two real calls. `html` is used for the email body because that is the supported rich body field; the PDF request uses `html`, `page_size`, `orientation`, and `store`.

## Limits of this example

The sample does not persist marketplace orders, authenticate buyers, or add tax rules. Those are application decisions that belong around this workflow. It demonstrates the PDF and buyer-update boundary and leaves the returned invoice data available for the caller to store in its own order record.

## License

MIT

## Before you deploy: Marketplace Invoice PDF

The code stays simple on purpose — here's what to set up before going live: The details below apply to Marketplace Invoice PDF.

**Account & key**

**Marketplace Invoice PDF:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Marketplace Invoice PDF: PDF**
- **Marketplace Invoice PDF:** Generation draws on credit; large/complex documents cost more — watch `GET /v1/account/usage`.

**Marketplace Invoice PDF: Email deliverability (required for real sending)**
- **Marketplace Invoice PDF:** By default mail goes through a **shared** verified sender — fine for tests, but generic From + limited volume + shared reputation.
- **Marketplace Invoice PDF:** For production, verify **your own** domain: `POST /v1/email/domain/verify` with `{"domain":"mail.yourco.com"}`, add the returned **SPF / DKIM / DMARC** DNS records, then send with `from: "you@mail.yourco.com"`.
- **Marketplace Invoice PDF:** Use a dedicated subdomain and **warm it up** (ramp volume over days) to protect deliverability.
