title: Stripe Integration Guide: Checkout and Subscriptions
description: A plain English Stripe integration guide: Payment Links, Checkout or embedded forms, subscriptions, webhooks, testing, and the mistakes that cost businesses money.
date: 2026-12-11
category: Guides
keywords: api integration for payment, api integration for payment gateway, api integration for website, api integration cost, api integration patterns, api integration testing, web app development, custom web application, build saas app, build saas application, saas development, saas development cost, build a web app, mobile app development for ecommerce, ecommerce website development, ecommerce website for digital products, online store for small business, hire a developer for a project, hire web developers in usa, hire web developer uk, web app developer for hire, api developer, saas mvp development cost
faq: What is the easiest way to accept payments with Stripe? || Payment Links need no code at all: you create a link in the Stripe dashboard and share it. Stripe Checkout, a hosted payment page, is the next step up and still needs only a small amount of server code.
faq: Should I use Stripe Checkout or build my own payment form? || Start with Checkout unless you have a clear reason not to. It handles cards, wallets, many local payment methods, tax and authentication for you. An embedded form gives more design control but takes more work to build and test.
faq: How do subscriptions work in Stripe? || You create products and prices in Stripe, the customer subscribes through Checkout, and Stripe charges them on schedule. Your app listens for webhooks to grant or remove access, and the Customer Portal lets customers update cards or cancel.
faq: Can I use Stripe in a mobile app? || Yes, for physical goods and services. For digital content used inside an iPhone or Android app, Apple and Google have their own payment rules that change over time, so check the current store guidelines before you decide.
---
Stripe is one of the most popular ways to take payments on a website or app, especially for businesses selling to customers in the US, UK and Europe. It can be as simple as a link you send by email or as complete as a full subscription system for a SaaS product. This guide walks through the options from simplest to most custom, explains subscriptions and webhooks in plain English, and lists the mistakes I see most often.

If most of your customers are in Nigeria or elsewhere in Africa, read [payment integration in Nigeria](/blog/payment-integration-nigeria/) first, because Paystack or Flutterwave may suit you better or work alongside Stripe.

## Four ways to take payments with Stripe

### 1. Payment Links (no code)

Create a product in the Stripe dashboard, generate a link, and share it in an email, a WhatsApp message or a button on your site. Good for selling a few services, taking deposits, or testing demand before you build anything.

**Limit:** your site does not automatically know who paid, unless you connect it with an automation or webhook.

### 2. Stripe Checkout (hosted page)

Your server creates a checkout session, the customer is sent to a Stripe hosted payment page, then returns to your site. Stripe handles card entry, Apple Pay and Google Pay, many local payment methods, bank authentication and receipts.

For most businesses this is the right starting point. The page is well tested, it adapts to the customer's country and device, and card details never touch your server.

### 3. Embedded payment form (Elements)

Stripe's Payment Element puts the payment form inside your own page. You get more control over design and flow, which can matter for a custom web application or a multi step checkout. The trade off is more work: you handle more of the states (loading, errors, authentication) yourself.

### 4. Fully custom flows

Marketplaces that pay out to sellers (Stripe Connect), saved cards charged later, usage based billing, or deposits followed by a balance payment. This is where an experienced developer earns their fee, because the edge cases multiply.

## Subscriptions: how they actually work

Subscriptions are where many businesses want Stripe most, and where integrations most often go wrong.

### The pieces

- **Product and price.** For example, "Pro plan, monthly" and "Pro plan, yearly".
- **Customer.** Stripe's record of the person or company paying.
- **Subscription.** Links the customer to a price and charges them on schedule.
- **Invoice.** Created for each billing period, paid automatically from the saved card.

### The flow

1. The customer picks a plan on your site.
2. Your server creates a Checkout session in subscription mode.
3. The customer pays; Stripe creates the subscription.
4. Stripe sends your server a webhook. Your app gives the customer access.
5. Each month or year, Stripe charges again and sends another webhook.
6. If a payment fails, Stripe retries and notifies you. Your app decides when to pause access.
7. If the customer cancels, a webhook tells your app to remove access at the end of the period.

### The Customer Portal

Stripe offers a ready made portal where customers update their card, download invoices, switch plans or cancel. Turning it on saves you building those screens and cuts support emails.

If you are building a membership or SaaS product, see my articles on [subscription websites](/blog/subscription-website/) and [SaaS development](/blog/saas-development-guide/) for the product side.

## Webhooks: the part that matters most

A webhook is a message Stripe sends to your server when something happens: a payment succeeded, a subscription renewed, a card failed, a refund went through, a customer disputed a charge.

Why it matters: the customer's browser is not reliable. They might close the tab, lose signal, or never return to your thank you page. If your app only grants access when the browser comes back, some paying customers get nothing. If your app grants access when the browser says "success" without checking, someone can fake it.

A solid integration:

- **Trusts webhooks, not the browser,** for anything involving money or access
- **Verifies the signature** on every webhook, so only Stripe can trigger it
- **Handles duplicates.** Stripe may send the same event more than once. Processing it twice must not create two orders.
- **Handles events arriving out of order**
- **Logs everything,** so you can answer "did this customer pay?" in seconds

The same pattern applies to API integration for payment gateways generally, which is why I check it first when someone asks me to fix a payment problem. It also comes up when I fix Bubble apps, covered in the [Bubble developer guide](/blog/bubble-developer-guide/).

## Testing before you go live

Stripe has a full test mode with test card numbers, including cards that decline, cards that require authentication, and cards that fail on renewal. Before launch, test:

- A normal successful payment
- A declined card
- A card that requires bank authentication (common in Europe and the UK)
- A subscription renewal and a failed renewal (Stripe lets you simulate time passing for subscriptions)
- A cancellation
- A refund
- Your webhook endpoint receiving and processing each event

Then make one small real payment and refund it. Test mode cannot catch everything, such as a wrong live key or a webhook pointed at the test endpoint.

## Things Stripe can handle for you

- **Tax.** Stripe Tax can calculate sales tax or VAT where you are registered.
- **Fraud screening.** Stripe Radar flags suspicious payments.
- **Receipts and invoices.** Sent automatically, with your branding.
- **Retries.** Stripe retries failed subscription payments on a schedule you set.
- **Multiple currencies.** Show prices in the customer's currency.

Use these before building your own versions.

## Stripe in mobile apps

Stripe has SDKs for iPhone and Android, and works well for physical products, services and bookings. For digital content or features opened up inside an app, Apple and Google have their own rules about in app purchases, and those rules have been changing in some countries. Check the current guidelines before you design the payment flow. Many apps take subscriptions on the website and let users log in to the app.

## What a Stripe integration costs

Stripe charges a fee per successful payment, with different rates for international cards, currency conversion and some features. Check Stripe's pricing page for your country.

The development cost depends on which of the four levels above you need. A Payment Link costs almost nothing to set up. Checkout for a simple product is a small job. A subscription system with plans, trials, upgrades, team seats and an admin view is a real piece of web app development. Write down your plans, prices, trial rules and what happens on a failed payment before asking for a quote; that list alone makes any estimate far more accurate.

## Mistakes to avoid

- Granting access from the browser redirect instead of a webhook
- Not verifying webhook signatures
- Secret keys in front end code or a public repository
- Hard coding prices in your app instead of reading them from Stripe
- No plan for failed renewals
- Forgetting to switch webhooks and keys from test to live
- Creating a new Stripe customer every time the same person pays

If you need Stripe Checkout, subscriptions or a custom payment flow added to your website or app, or your current setup is losing payments, [book a free call](/#book). I work with clients worldwide, and I will tell you the simplest setup that does the job.
