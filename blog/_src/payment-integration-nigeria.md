title: Payment Integration in Nigeria: Paystack and Flutterwave
description: Payment integration in Nigeria and Africa explained: Paystack vs Flutterwave, cards, bank transfer and USSD, international payments, webhooks and mistakes to avoid.
date: 2026-12-10
category: Guides
keywords: api integration for payment gateway, api integration for payment, api integration for website, api integration cost, api integration for whatsapp, api integration for e invoicing, web developer nigeria, website developer in nigeria, web developer in lagos, app developer nigeria, mobile app developer nigeria, cost of website development in nigeria, online store for small business, create an online store for small business, ecommerce website cost, ecommerce website development, ecommerce website for digital products, website for small business sales, api developer, api integration patterns
faq: Which is better in Nigeria, Paystack or Flutterwave? || Both are reliable and widely used. Paystack is often praised for a simple dashboard and developer experience, while Flutterwave covers more African countries and currencies. Compare current fees, payment methods, payout times and the countries your customers are in.
faq: Can a Nigerian business accept international card payments? || Yes, both Paystack and Flutterwave can accept international Visa and Mastercard payments, though you may need to request or enable it on your account. Check how international payments are priced and in which currency you will be paid out.
faq: Do I need a registered business to use Paystack or Flutterwave? || You can often start with limited features as an individual or starter business. Full activation and higher limits usually require business registration documents. Check each provider's current onboarding requirements.
faq: Why do I need webhooks for payment integration? || A webhook is a message the payment provider sends to your server when a payment really succeeds. Without it, a closed browser tab or poor network can leave you with a paid customer and no order, or an order with no payment.
---
Taking payments online in Nigeria is far easier than it was a few years ago. Paystack and Flutterwave let a small business accept cards, bank transfers and USSD on a website or app, and settle the money into a Nigerian bank account. The integration itself is not hard, but the details decide whether payments work reliably. This guide explains the options, how the integration works, and the mistakes I see most.

## The main payment providers

### Paystack

A Nigerian company, acquired by Stripe in 2020, operating in Nigeria and several other African markets. Known for a clean dashboard, clear documentation and a checkout most Nigerian customers already recognise.

### Flutterwave

Also founded by Nigerians, operating across many African countries and currencies. A strong choice when you sell in several African markets or need mobile money in East and West Africa.

### Others worth knowing

Monnify, Interswitch, Remita, OPay and others each have their place. Remita, for example, is common for payments to government bodies. For most small businesses selling to the public, Paystack or Flutterwave is the practical start.

### What about Stripe?

Stripe is the default in the US, UK and Europe, but at the time of writing it does not let you open an account as a business registered only in Nigeria. Some founders register a company abroad to use it. If your customers are mostly outside Africa, read my [Stripe integration guide](/blog/stripe-integration-guide/). Many businesses end up using both: Paystack or Flutterwave at home, Stripe abroad.

## Payment methods your customers expect

A good checkout in Nigeria offers more than cards:

- **Debit cards** (Verve, Mastercard, Visa)
- **Bank transfer.** Many customers prefer it. The provider gives a temporary account number and confirms the transfer automatically.
- **USSD.** Works on any phone, even without data.
- **Mobile money** in Ghana, Kenya and other markets.
- **Apple Pay or Google Pay** where supported.

Turn on the methods your customers actually use. Leaving out bank transfer is a common reason for abandoned checkouts here, because many people trust it more than typing card details.

## International customers and international cards

If you sell to customers abroad, or to Nigerians in the diaspora, you have three common setups:

1. **Paystack or Flutterwave with international cards enabled.** Customers abroad pay with their cards; you are paid in naira or, depending on your account, in another currency. Check pricing, because international cards usually cost more than local ones.
2. **Price in dollars, settle in dollars.** Some providers support USD accounts for eligible businesses. Useful if your costs are in dollars.
3. **A second provider for foreign customers.** For example, Stripe through a foreign registered company.

Be clear on your pricing page which currency the customer pays in. Surprise conversions at checkout cause abandoned carts and refund requests.

## How a payment integration works

Whether it is a website, a store or a mobile app, a solid API integration for a payment gateway follows the same pattern.

### 1. Create the transaction on your server

Your backend tells the provider the amount, currency, customer email and a unique reference. The secret key lives only on the server. Never put a secret key in website code or a mobile app.

### 2. Send the customer to pay

Either a popup on your page (inline checkout), a redirect to the provider's hosted page, or a payment link. Hosted pages and popups are the easiest and safest, because card details never touch your server.

### 3. Verify the payment

When the customer returns, your server asks the provider "did reference X really succeed, for the right amount?" Only then do you mark the order paid.

### 4. Listen for webhooks

The provider also sends a webhook to your server when a payment succeeds, fails or is reversed. This catches the cases where the customer's network drops or they close the tab after paying. Verify that each webhook really came from the provider (they sign them), and make sure processing the same webhook twice does not create two orders.

### 5. Record and notify

Save the payment details, send a receipt, update stock, and notify your team. Many businesses like a WhatsApp or Telegram alert for each sale. That is a small API integration on top. For automated receipts and invoices, see [automating invoices and emails](/blog/automate-invoices-and-emails/).

## Features beyond one-off payments

- **Subscriptions.** Both providers support recurring card payments for memberships, software and classes. Plan for failed renewals: card expiry and insufficient funds are common, so send reminders and give customers a simple way to update their card.
- **Split payments.** Marketplaces can split each payment between the platform and the seller automatically.
- **Payment links and invoices.** Useful if you sell over WhatsApp or Instagram and do not need a full store yet.
- **Transfers and payouts.** Paying vendors, riders or staff from your balance through the API.
- **Refunds.** Can be triggered from the dashboard or by your system.

## What it costs

Providers charge a fee per successful transaction, usually a percentage with a cap for local payments, and different pricing for international cards. Check their current pricing pages rather than trusting any old article (including this one) for exact numbers.

The development side varies with what you need. A payment button on an existing site is a small job. A store with stock, coupons, subscriptions and a dashboard is a much bigger one. My [ecommerce website guide](/blog/ecommerce-website-guide/) covers store costs, and [web developer in Lagos, Nigeria](/blog/web-developer-lagos-nigeria/) covers working with a developer here.

## Mistakes to avoid

- **Trusting the browser.** Marking an order paid because the page said "success" without verifying on the server. This is the most common and most expensive bug.
- **Secret keys in front end code.** Anyone can read them.
- **No webhook handling.** You will lose orders on bad networks.
- **Not checking the amount.** Verify the amount and currency match the order, not just that "a payment succeeded".
- **Testing only with test cards.** Make one small real payment, and one real refund, before launch.
- **Leaving the business on a personal account.** Register the provider account in the business name, with access for more than one person.
- **Ignoring failed payments.** Look at why payments fail. Sometimes a single missing payment method explains most of it.

## A pre-launch checklist

- Live keys in place, test keys removed
- Server side verification working
- Webhooks received, verified and safe to repeat
- Receipts sending correctly
- Bank transfer and USSD tested on a real phone
- International card tested if you sell abroad
- Refund tested
- Someone responsible for checking the dashboard each week

If you need Paystack, Flutterwave or both added to a website, store or app, or your current payment setup is losing orders, [book a free call](/#book). I am a developer based in Lagos, and I will tell you what your setup needs and what can safely wait.
