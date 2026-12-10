title: WhatsApp Chatbot for Business: Orders, Bookings, Support
description: How a WhatsApp chatbot for business handles orders, bookings and support, how the WhatsApp Business API works, what it costs, and the rules to follow.
date: 2026-12-10
category: AI and automation
keywords: build ai chatbot for whatsapp, build a chatbot for whatsapp, api integration for whatsapp, whatsapp api integration cost, build ai chatbot for business, ai chatbot in business, ai chatbot cost, cost to build ai chatbot, how to build an ai chat bot, build ai chatbot, ai chatbot companies, ai automation for small businesses, ai automation services for small businesses, ai automation agency for ecommerce, ai automation agency for local businesses, ai marketing automation for small businesses, workflow automation, business process automation, business process automation with ai, process automation for small business, api integration, api integration for payment, api integration cost, api integration charges, n8n developer, hire ai developers, ai developer for hire
faq: What is the difference between the WhatsApp Business app and the WhatsApp Business API? || The free WhatsApp Business app is for one phone and a few devices, with quick replies and simple auto messages. The WhatsApp Business Platform (often called the API) connects WhatsApp to software, so a chatbot, a CRM or several staff members can handle messages at scale.
faq: How much does WhatsApp API integration cost? || There are three parts: the build (chatbot logic and connections to your systems), Meta's message charges, which depend on the message type and the customer's country, and any provider or AI usage fees. Meta changes its pricing from time to time, so check its current rates before you plan.
faq: Can a WhatsApp chatbot take payments? || It can send a secure payment link from your payment provider and confirm the order when the payment succeeds. In some countries WhatsApp also offers built in payment features. The payment itself should always happen on the provider's secure page or system.
faq: Can I send marketing messages to anyone on WhatsApp? || No. Customers must opt in to receive messages from you, and messages you start outside a customer service conversation must use approved templates. Sending unwanted messages can get your number restricted.
---
In many markets, WhatsApp is where customers already talk to businesses. They message to ask prices, place orders, book appointments and chase deliveries. When those messages pile up, owners and staff end up answering the same questions all day from one phone. A WhatsApp chatbot, connected properly to your systems, can take much of that load. This guide explains how it works, what it costs, and the rules you need to know before you build one.

## WhatsApp Business app vs WhatsApp Business API

There are two ways a business uses WhatsApp:

**The WhatsApp Business app** is the free app you install on a phone. It has a business profile, a catalogue, labels, quick replies and simple greeting and away messages. It is great for a small shop with one person answering. It is not built for chatbots, many staff, or connections to other software.

**The WhatsApp Business Platform**, usually just called the WhatsApp Business API, lets software send and receive WhatsApp messages. Meta offers it directly (the Cloud API), and many providers such as Twilio and 360dialog offer access with their own tools on top. This is what you need for a real chatbot, a shared team inbox, or automatic messages from your store or booking system.

To use the API you need a verified Meta business account, a phone number dedicated to the API, and a display name that follows Meta's rules.

## What a WhatsApp chatbot can do

### Orders

A customer messages "Hi", sees a menu or product list, picks items, confirms the address, and gets a payment link. When the payment provider confirms payment, the bot sends an order confirmation and alerts your staff. Later it can send "out for delivery" and "delivered" updates.

### Bookings

The bot shows available services, asks for a date, checks real availability in your booking system, books the slot, and sends a reminder the day before. Customers can reply to reschedule or cancel. My [booking system guide](/blog/booking-system-for-business/) covers the booking side in detail.

### Support

The bot answers common questions (hours, prices, delivery areas, return policy), looks up order status by order number, and hands over to a person when the question is complex or the customer asks for a human.

### Lead capture

For service businesses, the bot asks a few qualifying questions, then passes a neat summary to sales. My [lead generation automation guide](/blog/lead-generation-automation/) shows how that fits into a wider funnel.

## Menu bots vs AI chatbots

There are two styles, and many good bots mix both.

**Menu or button bots** offer fixed choices: "1. Order, 2. Book, 3. Talk to us". They are predictable, cheap to run and easy to test. Customers who know what they want get through fast.

**AI chatbots** understand free text, such as "do you have the blue one in size 42 and can you deliver to Lekki tomorrow?". When you build an AI chatbot for WhatsApp, a language model reads the message and decides what to do, using tools to check stock or availability. They feel more natural but need guardrails so they do not invent prices or promises.

A practical pattern: buttons for the main paths, AI for free questions, and the AI only answers from your approved information. If you want the AI to answer from your own documents and policies, read my guide on [AI assistants that answer from company documents](/blog/rag-chatbot-company-documents/).

## The rules you must follow

WhatsApp is strict, and breaking the rules can get your number limited or blocked.

- **Opt in.** Customers must agree to receive messages from you, for example by ticking a box at checkout or messaging you first.
- **The customer service window.** When a customer messages you, a 24 hour window opens where you can reply freely.
- **Templates outside the window.** Messages you start (order updates, reminders, promotions) must use templates that Meta has approved in advance.
- **Template categories.** Templates are grouped into types such as marketing, utility (like order updates) and authentication (like one time codes), and the category affects the price.
- **Quality rating.** If many people block or report you, your number's quality drops and limits tighten.
- **Commerce policy.** Some products and services are not allowed on WhatsApp at all. Check Meta's policies for your industry.

## WhatsApp API integration cost

When people search for WhatsApp API integration cost, they usually mean three different things:

1. **The build.** Designing the conversation flows, connecting to your store, booking system, CRM or payment provider, setting up templates, building handoff to staff, and testing. This depends on how many flows and integrations you need. A bot that only answers FAQs and books appointments is a much smaller job than one tied to stock, payments and delivery tracking.
2. **Meta's charges.** Meta charges for certain messages, mainly template messages you send, and rates depend on the template category and the customer's country. Replies inside the customer service window have generally been free or very cheap. Meta has changed its pricing model before, so always check the current official rates.
3. **Provider and AI fees.** If you use a provider on top of Meta, they may charge a monthly fee or a markup per message. If the bot uses an AI model, each response has a small usage cost.

So the honest answer to "what is the AI chatbot cost on WhatsApp?" is: a one time build, plus running costs that grow with message volume. Ask any developer or provider to estimate both at your real volume. My [AI chatbot for website guide](/blog/ai-chatbot-for-website/) explains how AI usage costs work in more detail.

## How the pieces connect

A typical setup looks like this:

1. A customer sends a WhatsApp message.
2. Meta forwards it to your server (a webhook).
3. Your bot logic decides what to do, sometimes asking an AI model.
4. The bot calls your other systems through API integrations: stock, bookings, payments, CRM.
5. The bot replies through the WhatsApp API.
6. When needed, the conversation goes to a staff inbox.

The bot logic can be custom code, or built with an automation tool such as n8n, which works well for many small business flows. I have built n8n automations and a Slack bot for Upwork clients, and the same thinking applies to WhatsApp: clear triggers, clear actions, and good error handling when another system does not respond. My [n8n vs Zapier vs Make guide](/blog/n8n-vs-zapier-vs-make/) compares the tools.

## Step by step plan

1. **Export or review a month of chats.** What do customers ask most?
2. **Pick two or three flows** to automate first, such as order status, booking and FAQs.
3. **Decide where data lives**: your store, booking tool or a database.
4. **Set up the Meta business account and API number.** Use a number that is not active on the regular WhatsApp app.
5. **Write and submit templates** for confirmations and reminders.
6. **Build the flows with a clear "talk to a person" option** on every path.
7. **Test with staff and friendly customers.**
8. **Launch, then read conversations weekly** and fix where people get stuck.

## Mistakes to avoid

- Moving your main personal business number to the API without planning, then losing chat history or access on the phone app.
- Sending promotions to people who never opted in.
- Building a bot with no way to reach a human.
- Letting the AI quote prices it was never given.
- Forgetting to tell staff how handoff works, so customers wait in silence.

If you want a WhatsApp chatbot that takes orders, books appointments or answers support questions, [book a free call](/#book). We can map your most common chats and work out the simplest bot that saves you time, built to your budget.
