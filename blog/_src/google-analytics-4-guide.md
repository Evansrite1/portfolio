title: Google Analytics 4 Guide for Small Business Owners
description: A plain Google Analytics 4 guide: how GA4 works, setting it up properly, key events to track, the reports to check weekly, consent and common mistakes.
date: 2026-12-10
category: Websites
keywords: google analytics 4 guide, ga4 for small business, ga4 setup, ga4 key events, ga4 reports, website analytics, website for small business, business dashboard google, landing page analytics, consent mode, website traffic tracking
faq: What is Google Analytics 4? || Google Analytics 4 (GA4) is Google's free website and app analytics tool. It records visits and actions as events, shows where visitors come from and what they do, and replaced Universal Analytics, which stopped processing data in July 2023.
faq: What should a small business track in GA4? || Track the actions that matter to revenue as key events: enquiry form submissions, calls and WhatsApp clicks, bookings, purchases and sign-ups. Page views alone do not tell you whether the site is working.
faq: Why does GA4 show different numbers from other tools? || Tools count differently. Ad blockers, visitors who decline cookies, different definitions of a session and time zone settings all create gaps. Compare trends within one tool rather than expecting exact matches between tools.
faq: Do I need a cookie banner for Google Analytics 4? || In many places, including the EU and UK, yes, because GA4 uses cookies and collects data that requires consent. Google's consent mode lets GA4 respect the visitor's choice. Check the rules for where your visitors are.
---
Google Analytics 4 (GA4) is Google's free tool for measuring what visitors do on your website or app, and for a small business the setup that matters is simple: install it correctly, mark the actions that bring in money as key events, and check a few reports each week. Most owners have GA4 installed but cannot answer the basic question, "how many enquiries did the website bring in last month?" This guide fixes that.

## How does Google Analytics 4 work?

GA4 records everything as events: a page view, a scroll, a click on a phone number, a form submission, a purchase. Each event carries details such as the page, the device and where the visitor came from. Reports then group and count these events.

The older Universal Analytics, which stopped processing data in July 2023, was built around sessions and page views. GA4's event model is more flexible, but it means you must tell GA4 which events matter to your business. Those become "key events" (Google's newer name for what used to be called conversions).

## How do you set up GA4 correctly?

Create a GA4 property, add the tracking tag to every page of your site, turn on enhanced measurement, mark your important actions as key events, set your time zone and currency, and connect Google Search Console. Then test that events actually arrive.

A setup checklist:

1. **Create a property** in Google Analytics with your business's correct time zone and currency.
2. **Add a web data stream** for your domain and install the tag, either directly or through Google Tag Manager.
3. **Turn on enhanced measurement,** which tracks scrolls, outbound clicks, site search and file downloads automatically.
4. **Set data retention** to the longest available for your account (standard properties offer up to 14 months for detailed exploration data).
5. **Exclude internal traffic** from your own office so staff visits do not inflate numbers.
6. **Create your key events** for enquiries, bookings, calls and purchases.
7. **Link Google Search Console** to see which searches bring visitors.
8. **Test** using GA4's real-time and DebugView reports while you submit a test form.
9. **Give access** to the right people with their own logins, and make sure the business owns the account.

That last point mirrors advice I give about domains and hosting: the analytics account should belong to the business, not to a former agency or staff member.

## Which events should a small business mark as key events?

Mark the actions that lead to revenue: enquiry forms sent, booking completions, purchases, phone and WhatsApp clicks, quote requests and sign-ups. These tell you whether the website is doing its job.

| Business type | Key events to track |
|---|---|
| Service business | Contact form sent, booking completed, phone click, WhatsApp click |
| Online store | Add to cart, begin checkout, purchase (with value) |
| Consultancy or B2B | Call booked, quote request, brochure download |
| SaaS or app | Sign-up, trial started, plan upgraded |
| Local business | Directions click, phone click, booking |

The most reliable way to track a form is the "thank you" state after a successful submission, not the click on the submit button, which also fires when the form has errors. On the [Common Ground Engineering site](/work/cge/), visitors book a call directly on the page, which is exactly the kind of action that should be a key event.

## Which GA4 reports should you check every week?

Check four things: how many visitors arrived and from where, which pages they landed on, how many key events happened, and which channels produced those key events. Ten minutes a week is enough to spot problems and trends.

- **Reports > Acquisition > Traffic acquisition:** sessions and key events by channel (organic search, direct, social, referral, paid).
- **Reports > Engagement > Landing page:** which pages people arrive on and how they perform.
- **Reports > Engagement > Events:** confirm your key events are being recorded.
- **Search Console reports** (once linked): which Google searches bring visitors.

Ask the same questions every week: did key events go up or down, which channel changed, and did any landing page suddenly drop? If you want these in one place with numbers from other tools, a business dashboard in Google Looker Studio can combine GA4 with ad and sales data. My guide to [KPI dashboard examples](/blog/kpi-dashboard-examples/) shows which measures to put on it.

## Why might GA4 numbers look wrong?

GA4 rarely matches other tools exactly, because of ad blockers, visitors who decline cookies, different definitions and time zone settings. Treat GA4 as a reliable trend line, not an exact headcount.

Common causes of confusing numbers:

- **Consent choices:** visitors who decline analytics cookies may be modelled or not counted at all.
- **Ad blockers and privacy browsers:** they block the tag entirely.
- **Missing tag on some pages:** often new landing pages or checkout pages on another domain.
- **Spam or internal traffic:** your own team's visits counted as customers.
- **Thresholding:** GA4 may hide small numbers in some reports to protect privacy.

## How do privacy laws affect GA4?

In many regions, including the EU and UK, analytics cookies need the visitor's consent before they are set. Use a consent banner and Google's consent mode so GA4 respects each visitor's choice, and describe analytics in your privacy policy.

This is a practical summary, not legal advice. My guides to the [cookie consent banner](/blog/cookie-consent-banner/) and website privacy policies explain what to put in place and how to keep the banner honest.

## Common GA4 mistakes

- **No key events.** Without them, GA4 only tells you about traffic, not results.
- **Counting button clicks instead of successful submissions.**
- **The agency owns the account.** Make sure the business is the owner.
- **Never checking it.** Data you do not look at changes nothing.
- **Changing the site without checking tracking.** A redesign often breaks key events silently.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. When I hand over a website, I make sure the key events are tested and that the client knows which report answers "is the site working?"

## Key takeaways

- GA4 records everything as events; you must mark the important ones as key events.
- Track enquiries, bookings, calls and purchases, not just page views.
- Check traffic acquisition, landing pages and key events weekly.
- Expect gaps from consent choices and ad blockers; watch trends, not exact counts.
- The business, not a supplier, should own the GA4 account.

If your website has analytics installed but you still cannot tell what it brings in, [book a free call](/#book).
