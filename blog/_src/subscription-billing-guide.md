title: Subscription Billing Guide: Plans, Trials and Dunning
description: Subscription billing explained for business owners: pricing plans, trials, proration, failed payment recovery, invoices, tax and choosing a billing tool.
date: 2026-12-10
category: Apps and systems
keywords: subscription billing, recurring billing, saas billing, api integration for payment, api integration for payment gateway, api integration for e invoicing, saas developer for hire, web app developers for hire, ecommerce website development, website for small business sales, api integration cost, api developer, custom software
faq: What is dunning in subscription billing? || Dunning is the process of recovering failed recurring payments. It combines automatic retries on smart schedules with emails or messages asking the customer to update their card, and a clear rule for when access is paused or cancelled.
faq: Should I offer a free trial with or without a card? || A trial without a card brings more sign-ups, while a trial with a card usually converts a higher share into paying customers. Test what fits your product. Products that need setup time often do better without a card upfront.
faq: What is proration? || Proration means charging or crediting the difference when a customer changes plan mid-cycle. If they upgrade halfway through a month, they pay roughly half the price difference for the rest of that month. Billing tools can calculate this automatically.
faq: Which tools handle subscription billing? || Stripe Billing, Paddle, Chargebee and similar tools are common internationally, while Paystack and Flutterwave support recurring payments in Africa. The right one depends on your country, your customers and how complex your pricing is.
---
Subscription billing is the system that charges customers automatically on a schedule, handles plan changes and trials, recovers failed payments and produces invoices. Getting it right matters more than the sign-up page, because most lost subscription revenue comes from billing problems, not from people deciding to leave.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. My earlier guide on [building a subscription website](/blog/subscription-website/) covers logins and gated content; this one goes deep on the money side.

## What does a subscription billing system actually do?

A subscription billing system stores each customer's plan, charges them on the right date, retries failed payments, applies upgrades, downgrades and discounts, issues invoices and tells your app whether each customer should have access.

Think of it as six jobs:

1. **Plans and prices** (monthly, yearly, per seat, usage based)
2. **Trials and coupons**
3. **Recurring charges** on the right day, in the right currency
4. **Plan changes** with proration
5. **Failed payment recovery** (dunning)
6. **Invoices, receipts and tax**

## How should I structure my subscription plans?

Start with two or three plans that differ by a clear value line, such as number of users, projects or features. Too many plans slows buyers down and makes your billing logic harder to maintain.

Common pricing models:

| Model | How it charges | Good for | Watch out for |
|---|---|---|---|
| Flat rate | One price per period | Simple tools, memberships | Heavy users pay the same as light ones |
| Tiered | Basic, Pro, Business | Most SaaS | Clear limits between tiers |
| Per seat | Price times users | Team software | Customers sharing logins |
| Usage based | Pay for what you use | APIs, messaging, AI features | Surprise bills, needs good usage tracking |
| Hybrid | Base fee plus usage | Growing SaaS | More complex invoices |

Yearly plans with a discount improve cash flow and reduce churn, because there are fewer renewal moments where a card can fail.

## How do trials and coupons work?

A trial gives free access for a period, after which the first charge happens automatically if a card is on file. Coupons reduce the price for a set time or forever. Both should be handled by the billing tool, not by manual edits.

Decide in advance:

- Does the trial need a card?
- What happens on the last day if no card is added: pause, downgrade or delete?
- Do you send a reminder before the first charge? (You should. It prevents angry refunds.)
- Can coupons stack?

## Why do subscription payments fail, and how do I recover them?

Payments fail mostly because cards expire, are replaced, hit limits or are blocked by the bank. This is often called involuntary churn, and a good dunning process recovers a large part of it.

A sensible dunning flow:

1. Retry the charge automatically over several days, at different times.
2. Email the customer after the first failure with a one-click link to update the card.
3. Send a second, friendlier reminder a few days later.
4. Show a banner inside the app for logged-in users.
5. Pause access, rather than deleting data, after the final retry.
6. Let them reactivate instantly when they pay.

Card updater services offered by some providers refresh expired card details automatically, which quietly saves renewals.

## How are invoices and tax handled?

Each charge should produce an invoice or receipt with your business details, the customer's details, the period covered and any tax. B2B customers often need their company name and tax number on it.

Tax on subscriptions depends on where you and your customers are. EU and UK consumers are usually charged VAT based on their location for digital services, and some countries have e-invoicing rules for businesses, such as Saudi Arabia's ZATCA requirements. Tools with tax features, or a merchant of record like Paddle, reduce this work. This is practical guidance, not tax advice.

## Should I use a billing tool or build my own?

Use a billing tool. Building subscription logic from scratch means rebuilding retries, proration, card updates and invoices that mature tools already do well. Your custom work should be the connection between the tool and your app.

A typical setup:

- The billing tool holds plans, customers and payment methods.
- Your app listens to webhooks such as "payment succeeded", "payment failed" and "subscription cancelled".
- Your database stores a simple status per customer that controls access.
- A customer portal (built in or custom) lets people change plan, update card and download invoices.

If you are in Africa, Paystack and Flutterwave both support recurring card charges; for international SaaS, Stripe Billing is a common choice, and my [Stripe vs PayPal](/blog/stripe-vs-paypal/) comparison explains why. For the product side, see the [SaaS development guide](/blog/saas-development-guide/).

## What should a billing dashboard show you?

At minimum: monthly recurring revenue, active subscribers by plan, new sign-ups, cancellations, failed payments in recovery and refunds. These tell you whether problems are in sales, product or billing.

## Common subscription billing mistakes

- **Granting access from the browser redirect** instead of the webhook.
- **No reminder before trial ends**, which causes disputes.
- **Deleting accounts on the first failed payment.**
- **Hard-coding prices in the app**, so every price change needs a developer.
- **No easy cancel button**, which pushes people to dispute the charge with their bank, and in some places breaks consumer rules.
- **Ignoring currency.** Charging foreign customers in your currency can trigger bank declines and fees.

## How should cancellations work?

Cancellations should be easy, clear and recorded. Put a cancel option in the customer portal, confirm by email, and say exactly when access ends, usually at the end of the period already paid for.

A short optional question about why they are leaving gives you useful data, and offering a pause or a cheaper plan can keep some customers. Never hide the cancel button. Customers who cannot find it often dispute the charge with their bank instead, which costs you a fee and can put your payment account at risk.

## Key takeaways

- Billing problems, not unhappy customers, cause much subscription revenue loss.
- Keep plans few and clearly different; offer yearly options.
- Set up dunning with retries, reminders and pause rather than delete.
- Use a billing tool and connect it to your app through webhooks.
- Plan tax and invoices early, especially for EU, UK and Gulf customers.

If you are launching a subscription product or your renewals keep failing, [book a free call](/#book). I will look at your plans and billing flow and tell you where money is leaking.
