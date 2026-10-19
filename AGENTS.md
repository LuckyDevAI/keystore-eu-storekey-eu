# Project rules
- Extend the existing vendor, catalog and license pages rather than replacing established workflows, to preserve historical purchases.
- Separate product category, delivery and billing metadata; validate SaaS activation links as HTTPS without fetching vendor-provided URLs, to avoid leaking credentials or SSRF.
- Recurring Checkout uses platform charges and persisted offer-version Stripe prices; payouts remain owed until the existing maturity workflow, to preserve seller holding rules.
- Map Stripe customers to authenticated user IDs, never infer ownership from an email address, to prevent account confusion.
- Apply paid invoices transactionally through service-only RPCs with unique invoice IDs and subscription row locks; license periods come only from verified invoices, to prevent duplicate revenue or client-created access.
- Reconcile webhook events with current Stripe state, reject unsigned events and preserve manual license suspensions, to tolerate delayed and out-of-order delivery.
- Keep recurring license mutations server-controlled and distinguish billing blocks from manual suspension, to allow payment recovery without overriding staff decisions.