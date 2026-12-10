title: WhatsApp Commerce: Sell and Take Orders on WhatsApp
description: WhatsApp commerce for small businesses: catalogues, order flows, payment links, the Business Platform, automation, costs and how to connect it to a website.
date: 2026-12-10
category: AI and automation
keywords: whatsapp commerce, sell on whatsapp, whatsapp business catalog, api integration for whatsapp, whatsapp api integration cost, build a chatbot for whatsapp, build ai chatbot for whatsapp, online store for small business, website for small business sales, create an online store for small business, api integration for payment, api integration for website, ai automation agency for ecommerce
faq: Can I sell products directly on WhatsApp? || Yes. The WhatsApp Business app lets you add a catalogue, share products in chats and take orders. Payment usually happens through a payment link or transfer, though in a few countries WhatsApp offers in-chat payments.
faq: What is the difference between the WhatsApp Business app and the Business Platform? || The Business app is free and used on a phone by a person, suited to small volumes. The Business Platform (often called the API) connects WhatsApp to your systems, allowing automation, several team members and much higher volumes, with per-message charges set by Meta.
faq: How much does WhatsApp API integration cost? || There are two parts: Meta's message charges, which vary by country and message type, and the cost of building or subscribing to the software that connects WhatsApp to your store. Check Meta's current pricing and get a written scope for the build.
faq: Can a WhatsApp bot take orders automatically? || Yes. A bot can show products, collect size and address, send a payment link, confirm payment and pass the order to your team. Keep a simple way to reach a human, because many buyers still want to ask a question first.
---
WhatsApp commerce means selling through WhatsApp chats: customers browse your catalogue, ask questions, place orders and get a payment link, all in a conversation. For small businesses in Nigeria, the Gulf, India, Latin America and many other markets, WhatsApp is often where buying already happens, so the goal is to make those chats faster and more organised rather than to drag customers somewhere else.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. My guide to [WhatsApp chatbots for business](/blog/whatsapp-chatbot-business/) covers bots in general; this one focuses on selling and order handling.

## How do small businesses sell on WhatsApp today?

Most start with the free WhatsApp Business app: a business profile, a product catalogue, quick replies for common questions and labels to track orders. Customers message, the owner answers, sends bank details or a payment link, and arranges delivery.

That works well up to a point. The trouble starts when several staff need to reply from one number, when messages get missed at night, or when nobody can tell which orders have been paid.

## What are the stages of WhatsApp commerce?

Most businesses move through three stages, and each suits a different volume of orders.

| Stage | Tools | Good for | Signs you have outgrown it |
|---|---|---|---|
| 1. Business app | Catalogue, quick replies, labels | A few orders a day, one person replying | Missed messages, lost orders |
| 2. Shared inbox | Business Platform through a provider's inbox | Several staff, more chats | Repetitive questions, manual payment checks |
| 3. Automated commerce | Business Platform plus bot plus store or order system | Many orders, 24 hour buying | Needs ongoing maintenance |

You do not need to jump to stage 3. Many businesses do well at stage 2 for a long time.

## How do payments work on WhatsApp?

In most countries, payment happens outside the chat: you send a payment link from your gateway, or bank details for a transfer. In a few countries, WhatsApp has offered in-chat payments, but availability is limited, so check for your market.

The safest pattern is a unique payment link per order. When the customer pays, your gateway confirms it, and your system marks the order paid and sends a confirmation in the chat. This removes the "I've sent it, check your account" back and forth and protects you from fake transfer screenshots. For choosing a gateway, see [how to accept payments online](/blog/accept-payments-online/).

## How does an automated WhatsApp order flow work?

An automated flow guides the buyer through choosing a product, giving details, paying and getting confirmation, with a human available at any point.

A typical order flow:

1. Customer messages from an ad, your website button or a QR code.
2. The bot greets them and offers options: browse products, track an order, talk to a person.
3. They pick a product from the catalogue or a list.
4. The bot asks for size, quantity and delivery address.
5. It calculates delivery cost and sends a payment link.
6. Your gateway confirms payment through a webhook.
7. The bot confirms the order and the team gets an alert.
8. Delivery updates are sent automatically as the order moves.

The bot can be menu based or use AI to understand free text. Menu bots are cheaper and very predictable. AI bots handle open questions better but need careful limits so they do not invent prices or promises.

## Does WhatsApp commerce replace a website?

No, they work best together. A website handles browsing many products, Google search and buyers who prefer not to chat. WhatsApp handles questions, custom orders and customers who like a personal touch.

Connect them: put a WhatsApp button on product pages with the product name pre-filled in the message, and send website order confirmations and delivery updates on WhatsApp. My comparison of [Instagram shop vs website](/blog/instagram-shop-vs-website/) explains the same balance for Instagram sellers.

## What rules apply to WhatsApp business messaging?

Meta requires opt-in before you message customers first, uses approved templates for messages outside the customer service window, and limits promotional messaging. Break the rules and your number can be restricted.

Practical points:

- Collect clear opt-in, for example a checkbox at checkout.
- Use templates for order updates and reminders.
- Do not buy contact lists and broadcast to them.
- Give an easy way to stop messages.
- Respect privacy laws in your customers' countries.

## What does WhatsApp commerce cost?

The cost has three parts: Meta's per-message charges on the Business Platform, a provider or hosting cost for the inbox or bot, and the build cost of connecting it to your catalogue, payments and delivery. Meta's pricing changes, so check the current rates for your country.

What pushes build cost up:

- Live product and stock sync
- Payment links with automatic confirmation
- Delivery fee calculation by area
- AI that answers free text questions
- Several languages, such as English and Arabic

## Mistakes to avoid

- Removing the human option completely
- Bots that loop when the buyer types something unexpected
- Sending promotions too often and getting blocked
- Taking payment by screenshot instead of gateway confirmation
- Running the business number on one staff member's personal phone

## How do customers find my WhatsApp number?

Customers find you through click-to-chat links and buttons. Put a WhatsApp button on every product page, a link in your Instagram and Facebook bios, a QR code on packaging and receipts, and a click-to-WhatsApp option on ads if you run them.

Pre-fill the first message where possible, for example the product name and size, so your team or bot knows straight away what the customer wants. It saves one round of back and forth on every chat.

## Key takeaways

- Start with the free Business app; move up only when volume demands it.
- Use per-order payment links with automatic confirmation.
- Automate repetitive steps but always offer a human.
- Follow Meta's opt-in and template rules to protect your number.
- Pair WhatsApp with a website rather than choosing one.

If you take orders on WhatsApp and it is getting chaotic, [book a free call](/#book). I will look at how orders flow today and suggest the smallest change that saves the most time.
