title: API Security Basics: What Business Owners Should Ask
description: API security basics for non-developers: what an API is, the most common API risks, how keys and access should be handled, and what to ask your developer.
date: 2026-12-10
category: Apps and systems
keywords: api security, api security basics, api integration, api integration for website, api integration for payment, api integration for payment gateway, api integration for whatsapp, api integration for ai, api integration testing, api integration patterns, api developer, api key security, web app development
faq: What is API security? || API security is the set of protections that make sure only the right people and systems can use an API, and only in the ways they are allowed to. It covers login checks, permissions, key handling, input validation, rate limits and logging.
faq: What is the most common API security problem? || Broken object level authorization tops the OWASP API Security Top 10. It means an API returns or changes a record without checking that the requester is allowed to access that specific record.
faq: Where should API keys be stored? || On the server, in environment settings or a secrets manager, never in website or mobile app code that users can download. Each key should have only the permissions it needs and be rotated if it might have leaked.
faq: Do I need API security if I only use third-party integrations? || Yes. Every integration with a payment provider, CRM, WhatsApp or AI service uses keys that can be misused if leaked. You need to know where those keys are stored, who can see them and how to revoke them.
---
API security means making sure the connections your software uses to exchange data only work for the right people and systems, and only in the ways they are meant to. If your business has a web app, a mobile app or even a website connected to payments, bookings or a CRM, APIs are carrying your data, and a weak one can expose it quietly.

You do not need to write code to understand the basics. This guide explains the main risks in plain words and gives you the questions to ask whoever builds or maintains your systems.

## What is an API, and why does it need securing?

An API (application programming interface) is a doorway that lets one piece of software ask another for data or actions, like your app asking your database for a customer's orders. Because APIs are built for machines, they often expose more data, more directly, than a normal web page.

A website page shows what a designer chose to show. An API may return the whole record behind it, including fields the page never displays. If the API does not check who is asking, anyone who finds the address can request data directly.

## What are the most common API security risks?

The biggest risks are APIs that do not check whether the caller may access a specific record, weak login checks, leaked keys, returning more data than needed, and no limits on how often they can be called. The OWASP API Security Top 10 lists these as recurring problems.

| Risk | Plain explanation | What good looks like |
|---|---|---|
| Broken object level authorization | Changing an ID in a request returns someone else's record | Every request checks ownership of that exact record |
| Broken authentication | Weak or missing login checks on the API | Proper tokens, expiry, 2FA for admin actions |
| Excessive data exposure | API returns whole records, including private fields | Return only the fields the screen needs |
| No rate limiting | Unlimited requests allow scraping or password guessing | Limits per user, per IP and per key |
| Broken function level authorization | Normal users can call admin actions | Role checks on every sensitive endpoint |
| Leaked API keys | Keys in front-end code or public repositories | Keys on the server, least privilege, rotation |
| Unsafe third-party data | Trusting data from another service without checks | Validate and verify incoming data and webhooks |

## How should API keys and secrets be handled?

Keep API keys on the server, give each one only the permissions it needs, store them in environment settings or a secrets manager, and rotate them if there is any chance they leaked. Never place a secret key in website or mobile app code.

A practical key policy for a small business:

1. Keep a list of every API key: which service, what it can do, where it is stored, who can see it.
2. Use separate keys for development and live systems.
3. Choose restricted keys where the provider offers them (for example, read-only, or limited to certain actions).
4. Store keys in the hosting platform's environment settings, not in code or chat messages.
5. Remove keys for staff or suppliers who no longer work with you, and rotate shared ones.
6. Set up billing alerts on paid APIs, such as AI services, so a leaked key cannot quietly run up a large bill.

## What should an API check on every request?

Every request should prove who is calling, confirm they are allowed to perform this action, confirm they are allowed to touch this specific record, and validate the data they sent. Skipping any one of those four creates a gap.

In plain terms, the API should ask:

- **Who are you?** (authentication: a valid, unexpired token or key)
- **Can your role do this?** (function-level authorization: staff cannot call admin actions)
- **Is this record yours?** (object-level authorization: the invoice belongs to you)
- **Is this data sensible?** (validation: correct types, lengths and formats)

Database rules can back this up. In my guide to [row-level security](/blog/row-level-security-explained/) I explain how the database itself can refuse to return rows that do not belong to the caller, which is how I approached access on the [Sky Team Ife dashboard](/work/sky-team-ife/).

## How do you secure third-party API integrations?

Treat every integration (payments, WhatsApp, CRM, AI) as a trust relationship: protect its keys, verify the messages it sends you, and limit what it can access. Most small businesses use more APIs through integrations than they build themselves.

Specific checks for common integrations:

- **API integration for payment gateways:** verify webhook signatures so fake "payment succeeded" messages are rejected, and confirm the amount on the server rather than trusting the browser.
- **API integration for WhatsApp or messaging:** protect the access token, and limit who can send messages through it.
- **API integration for AI services:** keep keys on the server, cap spending, and be careful what customer data you send to the model.
- **CRM and booking tools:** grant the integration only the objects it needs, not full admin access.

## How is API security tested?

Through code review, automated scanning, and API integration testing that deliberately tries the wrong things: calling as another user, as no user, with bad data, and too often. A security test should try to break the rules, not just confirm the happy path works.

A simple test plan for a new API:

1. Call each endpoint without logging in. It should refuse.
2. Log in as user A and request user B's records. It should refuse.
3. Log in as a normal user and call admin actions. It should refuse.
4. Send oversized, missing or wrongly typed fields. It should reject them cleanly.
5. Send many requests quickly. Limits should kick in.
6. Check responses for fields the client does not need.

For higher-risk systems, an independent tester adds a fresh view. My guide to [penetration testing for small business](/blog/penetration-testing-small-business/) explains when that is worth it.

## Questions to ask your API developer

- How does each endpoint confirm who is calling and what they may access?
- Where are our API keys stored, and who can see them?
- Do we verify webhooks from payment and other providers?
- What rate limits are in place?
- Are important API actions logged, and for how long?
- How do we revoke a key quickly if it leaks?

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and these are the questions I build answers to on every web app development project.

## Key takeaways

- APIs often expose more data than web pages, so they need their own protection.
- Every request should check who is calling, their role, their ownership of the record, and the data sent.
- Keep API keys on the server, limited in scope, listed and rotatable.
- Verify webhooks and cap spending on paid APIs.
- Test by trying the wrong things, not only the right ones.

If you want a plain-English review of the APIs and integrations behind your business, [book a free call](/#book).
