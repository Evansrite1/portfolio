title: Cal.com and Calendly Integration: Connect Your Bookings
description: How to integrate Cal.com and Calendly with your website, CRM, payments and team chat: embeds, webhooks, routing forms and which booking tool to choose.
date: 2026-12-10
category: AI and automation
keywords: api integration, api integration for website, api integration for payment, workflow automation, workflow automation tools, process automation for small business, ai automation for small businesses, crm development, custom crm, website for small business, ai automation setup for small businesses, ai automation agency for local businesses
faq: Should I use Cal.com or Calendly? || Both handle booking well. Calendly is very polished and widely known. Cal.com is open source, can be self-hosted and is flexible for developers. Compare current plans, since features like webhooks, routing and team scheduling vary by tier.
faq: How do I add Cal.com or Calendly to my website? || Both offer embed codes for an inline calendar, a pop-up or a floating button. Paste the code into your page, or use a plugin for your website builder, then test it on mobile.
faq: Can bookings go straight into my CRM? || Yes. Both tools have direct integrations with popular CRMs, and both can send webhooks so a workflow tool or custom code can create or update contacts and deals on every booking, reschedule and cancellation.
faq: Can I take payment when someone books? || Both tools can collect payment at booking through supported payment integrations such as Stripe, depending on your plan. This suits paid consultations and reduces no-shows.
---
Cal.com and Calendly integration means connecting your booking tool to the rest of your business (website, CRM, payments, calendar, team chat and reminders) so a booking automatically creates the contact, alerts the right person and starts the follow-up. Both tools offer website embeds, ready-made integrations and webhooks, which together cover almost every setup a small business needs.

## Cal.com or Calendly: which should I choose?

Choose Calendly for a polished, widely recognised tool with minimal setup, and Cal.com if you want open source, self-hosting or deeper developer control. Both handle standard scheduling well.

| | Calendly | Cal.com |
|---|---|---|
| Ease of setup | Very easy | Easy |
| Open source | No | Yes |
| Self-hosting | No | Possible |
| Website embeds | Inline, pop-up, button | Inline, pop-up, button |
| Webhooks | Available on some plans | Available |
| Routing forms | Available on some plans | Available |
| Payments at booking | Supported integrations | Supported integrations |
| Best for | Teams wanting a familiar, hosted tool | Teams wanting flexibility or control of data |

Plans and features change, so check each tool's current pricing page for webhooks, routing and team features before you commit.

## How do I embed a booking calendar on my website?

Copy the embed code from your booking tool and paste it into your page, choosing inline, pop-up or floating button. Most website builders also have plugins that do this for you.

Which style to use:

- **Inline:** the calendar sits on the page. Best for a dedicated "Book a call" page.
- **Pop-up on click:** a button opens the calendar. Best for adding booking to many pages without clutter.
- **Floating button:** always visible in a corner. Useful for service businesses where booking is the main action.

Check it on a phone. Booking calendars are often cramped on small screens, and most bookings happen on mobile.

## What can a booking integration do?

A booking integration can create CRM records, alert your team, take payment, send reminders and start onboarding. Here is what a complete flow looks like.

1. **Visitor books** on your site through the embedded calendar.
2. **Calendar event created** in your Google or Microsoft calendar with the video link.
3. **Payment taken** if it is a paid consultation.
4. **CRM updated:** contact created or matched by email, deal created at "call booked".
5. **Team alerted** in Slack, Telegram or email with the booking details and the visitor's answers.
6. **Reminders sent** by email or SMS before the call.
7. **Reschedules and cancellations** update the CRM, calendar and alerts.
8. **After the call,** a follow-up task or email starts based on the outcome.

On the Common Ground Engineering site (/work/cge/), visitors book a call on the page through Cal.com and the team gets a Telegram message at once. That single connection means a booking is never sitting unseen.

## How do I set up the integration step by step?

Start with the ready-made integrations, then use webhooks for anything they do not cover.

1. **Connect your calendars** so the tool only offers genuinely free times. Include every calendar you use.
2. **Set up event types:** length, buffers before and after, minimum notice, maximum bookings per day.
3. **Add booking questions.** Ask only what helps you prepare: company, what they need, budget range if relevant.
4. **Connect video conferencing** so each booking gets its own link.
5. **Turn on built-in integrations** for your CRM, payments and reminders where available.
6. **Add webhooks for the rest.** Subscribe to booking created, rescheduled and cancelled events, and send them to a workflow tool or your own server.
7. **Map the data.** Booking answers into CRM fields, event type into deal type, and the UTM source from your page if the tool passes it through.
8. **Test all three events:** book, reschedule and cancel. Check each system updates correctly.

If webhooks are new to you, /blog/webhooks-explained/ explains how they work and how to secure them.

## What are routing forms and when do I need them?

Routing forms ask a few questions before showing a calendar, then send the visitor to the right person or event type. You need them when different enquiries should reach different people.

Examples:

- A consultancy routes "new project" enquiries to sales and "existing client" to account managers.
- A clinic routes new patients to a longer first appointment.
- An agency routes small budgets to a discovery call and large ones to a senior partner.
- Visitors who are clearly not a fit see a helpful page instead of a calendar.

Routing forms save time for both sides. Keep them to three or four questions.

## Should I build a custom booking system instead?

Build a custom booking system only when your scheduling rules do not fit these tools: complex resources like rooms and equipment, multi-step services, deposits with special rules, or booking that is the core of your product.

For most consultants, agencies and service businesses, Cal.com or Calendly plus a few integrations is enough. If you are weighing it up, the booking system guide at /blog/booking-system-for-business/ covers the trade-offs.

## What booking integration mistakes should I avoid?

The common mistakes are double bookings, ignoring reschedules and asking too many questions.

- Not connecting every calendar, so personal events get booked over.
- Integrations that handle new bookings but not reschedules or cancellations.
- Ten booking questions that put people off.
- No buffer time between calls.
- Time zone confusion in confirmation emails or alerts.
- No alert to the team, so bookings are noticed only on the day.

## Key takeaways

- Calendly is the most familiar hosted option; Cal.com adds open source and self-hosting.
- Embed booking where visitors decide, and check it on mobile.
- Connect calendars, CRM, payments, alerts and reminders so every booking starts a flow.
- Handle reschedules and cancellations as carefully as new bookings.
- Use routing forms to send each visitor to the right person.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and I connect booking tools to websites, CRMs and team chat. If bookings still need copying into other systems, book a free call at /#book.
