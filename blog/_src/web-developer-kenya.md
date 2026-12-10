title: Hiring a Web Developer for a Business in Kenya
description: Hiring a web developer for a business in Kenya: M-Pesa with Paybill and Till, Kenya's Data Protection Act, eTIMS invoicing, Swahili content and costs.
date: 2026-12-10
category: Hiring a developer
keywords: hire a web developer, hire a software developer, hire web developer online, hire freelance developers, web developer for hire, software developer for hire, api integration for payment gateway, api integration for payment, api integration for e invoicing, api integration, online store for small business, ecommerce website development, how to hire a web developer, cost to hire software developer
faq: Can my website accept M-Pesa payments? || Yes. Safaricom's Daraja API lets websites and apps request M-Pesa payments through STK push, where the customer gets a prompt on their phone and enters their PIN. Some payment gateways also offer M-Pesa without a direct integration.
faq: What is the difference between Paybill and Till numbers? || Both receive M-Pesa payments for businesses. Paybill numbers usually use an account reference, which suits invoices and orders, while Till numbers (Buy Goods) are simpler and common in retail. Your developer can integrate either through the API.
faq: Does Kenya have a data protection law? || Yes. The Data Protection Act, 2019 is overseen by the Office of the Data Protection Commissioner, and many data controllers and processors must register. Websites collecting personal data should have a privacy notice and proper security.
faq: Does my online store need eTIMS invoices? || Kenya Revenue Authority requires many businesses to issue invoices through eTIMS. If your website or system generates invoices, check with your accountant whether they need to connect to eTIMS.
---
When you hire a web developer for a business in Kenya, the first thing to check is whether they have integrated M-Pesa properly, because most Kenyan customers expect to pay with it. After that, look at how they handle Kenya's Data Protection Act, eTIMS invoicing where it applies, and fast mobile-first pages.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. I am based in Lagos, Nigeria, two hours behind Nairobi, and work remotely; I do not have an office in Kenya. This guide covers what a Kenyan business should look for in any developer.

## Why is M-Pesa integration the first thing to check?

M-Pesa is how a very large share of Kenyans pay for everyday things, from groceries to school fees. A Kenyan website or app without M-Pesa forces most customers into slower or unfamiliar options, and many simply leave.

A proper integration means the customer types their phone number, gets an STK push prompt on their phone, enters their PIN, and the website confirms the order automatically within seconds. No copying Paybill numbers, no screenshots of confirmation SMS.

## How does M-Pesa integration work?

M-Pesa integration works through Safaricom's Daraja API, or through a payment gateway that wraps it. Your server requests a payment, Safaricom prompts the customer, and Safaricom sends a callback to your server with the result.

The steps a developer follows:

1. Register your Paybill or Till number for API access with Safaricom.
2. Build and test in Safaricom's sandbox environment.
3. Your server requests an STK push with the amount, phone number and an order reference.
4. The customer approves on their phone.
5. Safaricom sends a callback to your server; your system verifies it and marks the order paid.
6. If no callback arrives, your system queries the transaction status before giving up.
7. Move to live credentials after Safaricom's approval.

| Option | How it works | Good for |
|---|---|---|
| Direct Daraja integration | Your system talks to Safaricom's API | Full control, custom flows |
| Gateway with M-Pesa | Gateway handles M-Pesa plus cards | Stores wanting one checkout for all methods |
| Manual Paybill instructions | Customer pays, you check statements | Very small volume only |

Flutterwave and Paystack, along with Kenyan gateways, offer M-Pesa together with card payments. Compare current fees and settlement times.

## What other payment methods should a Kenyan site offer?

Offer cards for customers who prefer them and for international buyers, Airtel Money if your customers use it, and bank options for larger B2B payments. For subscriptions, check whether your gateway supports recurring payments with the methods you need.

The general integration principles, such as server verification and webhooks, are the same as in my guide to [payment integration in Nigeria](/blog/payment-integration-nigeria/).

## What does Kenya's Data Protection Act require from websites?

The Data Protection Act, 2019 requires organisations to process personal data lawfully, fairly and securely, and many data controllers and processors must register with the Office of the Data Protection Commissioner. Websites collecting names, phone numbers or ID numbers are covered.

In practice:

- Collect only the data you need, especially ID numbers
- Publish a clear privacy notice
- Get consent for marketing SMS and emails
- Secure admin accounts and limit staff access
- Check whether your organisation must register with the ODPC

This is practical guidance, not legal advice.

## How does eTIMS affect online stores and systems?

The Kenya Revenue Authority's eTIMS system requires many businesses to issue tax invoices electronically through approved channels. If your website, POS or business system creates invoices, they may need to connect to eTIMS.

Discuss this with your accountant before building checkout or invoicing, so the developer can plan an integration with eTIMS or with accounting software that already supports it. It is far easier to plan early than to retrofit.

## Should the site be in English, Swahili or both?

Most Kenyan business websites are in English, and that works for many audiences. Adding Swahili for key pages helps when serving customers who prefer it, especially for consumer services and outside Nairobi. Write Swahili content with a fluent writer rather than machine translation.

## What should I look for when hiring a developer in Kenya or abroad?

Look for live projects with M-Pesa working, clear written quotes, and agreements that keep the domain, hosting and code in your company's name. Location matters less than evidence and communication.

Ask:

- Can you show a live site or app with M-Pesa STK push?
- How do you handle failed or delayed callbacks?
- Who registers the Daraja app and holds the credentials?
- How will invoicing work with eTIMS if needed?
- What support do you offer after launch?

My guide to [finding a developer you can trust](/blog/find-a-developer-you-can-trust/) covers general red flags.

## What drives website cost in Kenya?

Cost depends on the number of pages or products, M-Pesa and card integration, eTIMS or accounting links, SMS or WhatsApp notifications, delivery logic, dashboards and support. A brochure site with an M-Pesa button is a much smaller job than a store with stock, delivery and invoicing.

## How should SMS and WhatsApp notifications work?

Send an instant confirmation when payment succeeds, an update when the order ships or the booking is confirmed, and a reminder before appointments. Many Kenyan customers rely on SMS, while others prefer WhatsApp, so choose based on your audience.

SMS gateways such as Africa's Talking let a website send messages automatically, and the WhatsApp Business Platform handles template messages for updates. Keep messages short, include the order or booking reference, and give a way to reply or call. Get consent before sending marketing messages, and keep order updates separate from promotions.

## Key takeaways

- M-Pesa with STK push is essential for most Kenyan customers.
- Handle callbacks properly and verify every payment on the server.
- Check eTIMS requirements before building invoicing.
- Follow Kenya's Data Protection Act and check ODPC registration.
- Keep Daraja credentials, domain and code in your company's name.

If you run a business in Kenya and need a website or system with M-Pesa built in properly, [book a free call](/#book). I will tell you what your setup needs and what can wait.
