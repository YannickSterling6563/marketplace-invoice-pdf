# Emailing a marketplace invoice without a handoff bucket

This repo walks a single marketplace order from checkout payload to PDF invoice to buyer notification. It starts from the actual request body, validates it with Zod, renders a small HTML invoice, then sends the resulting reference to the buyer.

Infrai is the boundary here because one key and one base URL handle both PDF generation and email delivery. That means the renderer and mailer can share the same thin client instead of pulling in another provider or inventing a temporary transfer step.

## The decision

The usual choice here is Puppeteer or wkhtmltopdf inside your service. That keeps rendering local, but now browser binaries, fonts, and process limits sit directly on the order path. Another option is local rendering plus an upload before emailing. That works, but it introduces a handoff state into a flow where the only outcome that matters is “buyer notified.”

This example chooses `pdf.generate` followed by `email.send`. The API surface is kept explicit in [src/infrai_client.ts](src/infrai_client.ts), while [src/invoice_service.ts](src/invoice_service.ts) owns the marketplace logic: validate the order, compute line totals, generate the invoice, and notify the buyer. The main gotcha is treating the PDF request and the email request as two separately checked operations while reusing the same order id for retry keys.

## Run the local business check

Install the two development dependencies, then run:

```sh
npm install
npm test
```

The test input is order `TEST-7` with three Zines at `12.50` each. It expects invoice total `37.50` and rejects an invalid buyer email. This test is local and deterministic. No network calls.

## Try the real handoff

Set `INFRAI_API_KEY` in your shell and run the sample order:

```sh
INFRAI_API_KEY=your-key npm run demo
```

The demo uses order `MK-1042`, sends its generated invoice reference to `buyer@example.com`, and prints the returned `message_id`. The client parses the `{ok, data, error, metadata}` envelope before deciding success, retries a rate response with exponential backoff, and gives each write a stable request key derived from the order id.

## Why the files stay small

There is no framework route hiding behind this example. `run_invoice.ts` is the app-shaped entry point, the service is the business workflow, and the client only contains the two actual calls. `html` is used for the email body because that is the supported rich body field; the PDF request uses `html`, `page_size`, `orientation`, and `store`.

## Limits of this example

The sample does not persist marketplace orders, authenticate buyers, or apply tax rules. Those are app decisions that belong around this workflow. This repo focuses on the PDF and buyer-update boundary and leaves the returned invoice data available for the caller to store in its own order record.

## License

MIT

## Before you deploy: Marketplace Invoice PDF

The code is intentionally simple. Before you ship it, here’s what to set up for Marketplace Invoice PDF.

**Account & key**

**Marketplace Invoice PDF:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, and no SDK required from any language. Full account & top-up guide: https://docs.infrai.cc.

**Marketplace Invoice PDF: PDF**
- **Marketplace Invoice PDF:** Generation draws on credit; large or complex documents cost more, so keep an eye on `GET /v1/account/usage`.

**Marketplace Invoice PDF: Email deliverability (required for real sending)**
- **Marketplace Invoice PDF:** By default, mail goes through a **shared** verified sender. Fine for testing, but you get a generic From, limited volume, and shared reputation.
- **Marketplace Invoice PDF:** For production, verify **your own** domain: `POST /v1/email/domain/verify` with `{"domain":"mail.yourco.com"}`, add the returned **SPF / DKIM / DMARC** DNS records, then send with `from: "you@mail.yourco.com"`.
- **Marketplace Invoice PDF:** Use a dedicated subdomain and **warm it up** by ramping volume over a few days to protect deliverability.