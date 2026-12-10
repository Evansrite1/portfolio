title: Website Analytics Setup: What to Track and How
description: A simple website analytics setup for small businesses: GA4, Search Console, tracking enquiries as key events, consent, and the numbers worth checking.
date: 2026-12-10
category: Guides
keywords: website for small business owners, website for small business sales, website redesign for seo, website design tips for small business, custom website, workflow automation, process automation for small business, website maintenance cost for small business, custom small business website, website design for business
faq: What analytics should a small business website have? || At minimum, Google Search Console to see how you appear in search, and an analytics tool such as Google Analytics 4 or a privacy friendly alternative to see visits and enquiries. Track your main actions, like form submissions and calls, as key events.
faq: What is the difference between Google Analytics and Search Console? || Search Console shows how your site performs in Google search: which searches show your pages, impressions, clicks and indexing problems. Google Analytics shows what visitors do once they arrive, such as pages viewed and enquiries sent.
faq: Do I need a cookie banner for analytics? || It depends on where your visitors are and which tool you use. In the UK, EU and some other regions, analytics cookies usually need consent. Some privacy focused tools work without cookies, which can simplify things, but check the rules that apply to you.
faq: What are key events in Google Analytics 4? || Key events are the actions you mark as important in GA4, such as a contact form submission, a booking or a purchase. They used to be called conversions in GA4 reports, and they show which pages and sources bring real business.
---
A good website analytics setup for a small business has three parts: Google Search Console to see how people find you in search, an analytics tool such as Google Analytics 4 to see what visitors do, and tracking for the actions that matter, like enquiries, calls and bookings. Without the third part, you can see traffic but not whether it brings customers. Set this up at launch, and you will have real data to guide every future decision.

## Why does a small business need website analytics?

Analytics tells you where visitors come from, what they look at and whether they contact you, so you can spend time and money on what works. Without it, decisions about your website are guesses.

Questions analytics can answer:

- Which pages bring the most enquiries?
- Is Instagram, Google or referrals sending better visitors?
- Did the new homepage increase bookings?
- Which searches show your site in Google but get few clicks?
- Are mobile visitors leaving at a particular step?

## Which analytics tools should you use?

Most small businesses should use Google Search Console plus one visitor analytics tool. Google Analytics 4 is free and powerful; privacy focused tools are simpler and often avoid cookies.

| Tool | What it shows | Good for | Trade offs |
|---|---|---|---|
| Google Search Console | Searches, impressions, clicks, indexing issues | Every website | Search data only, not on site behaviour |
| Google Analytics 4 | Visitors, sources, pages, key events | Detailed tracking, ads integration | More complex; usually needs cookie consent in some regions |
| Plausible, Fathom, Umami | Simple visits, sources, goals | Clear dashboards, privacy focus | Less detail; most are paid or self hosted |
| Hosting analytics (Vercel, Cloudflare) | Basic traffic and performance | Quick overview | Limited goal tracking |
| Call tracking tools | Which sources lead to phone calls | Businesses where calls matter most | Extra cost and setup |

## How do you set up website analytics step by step?

Create your accounts in the business's name, connect them to your site, define your key actions, test them, and connect Search Console to Analytics. The whole setup can be done in a few hours for a typical small site.

1. Create a Google account owned by the business, not a personal account of a staff member or designer.
2. Add your site to Google Search Console and verify ownership, ideally with a DNS record covering the whole domain.
3. Submit your sitemap in Search Console.
4. Create a Google Analytics 4 property, or sign up for your chosen privacy friendly tool.
5. Add the tracking code to every page, directly or through Google Tag Manager.
6. Define key events: form submissions, booking confirmations, tap to call, WhatsApp clicks, purchases.
7. Set up a cookie consent banner if your tool and region require it.
8. Test every key event by completing it yourself and checking it appears in real time reports.
9. Link Search Console to Google Analytics.
10. Give your developer or marketer access as users, not as owners.

## What should you track as key events?

Track the actions that show someone wants to buy: enquiry forms, bookings, calls, WhatsApp clicks, quote requests, purchases and newsletter signups. Page views alone do not tell you if a website is working.

Useful key events for different businesses:

- **Service businesses:** contact form sent, call button tapped, booking completed
- **Online stores:** add to cart, checkout started, purchase
- **Consultants:** discovery call booked, proposal or guide downloaded
- **Restaurants:** reservation made, menu viewed, directions clicked
- **Local trades:** quote form sent, phone tapped, WhatsApp opened

The most reliable way to track forms is a "thank you" message or page that only appears after a successful submission. My guide to [contact form best practices](/blog/contact-form-best-practices/) covers making sure those submissions also reach you.

## How do you track where visitors come from?

Analytics tools detect most sources automatically, but you should add UTM tags to links you control, such as in social media bios, emails, ads and QR codes on printed materials. UTM tags are small labels added to a link that tell your analytics exactly where a visit came from.

For example, a link in your Instagram bio might include source=instagram and medium=social. A QR code on a flyer might use source=flyer and campaign=spring_offer. I built a free [QR code generator](/tools/) you can use with tagged links like these.

## How do you handle privacy and cookie consent?

Tell visitors what you track in your privacy policy, collect only what you need, and ask for consent where the law requires it. Rules differ between regions, so check what applies to your visitors.

Practical steps:

- Update your privacy policy to name your analytics tool and what it collects.
- Use a consent banner that lets people decline as easily as accept, where required.
- Configure Google Analytics consent settings correctly if you serve visitors in the UK or EU.
- Never send personal details like names or emails into analytics.

## Which numbers should you actually check?

Check a small set of numbers monthly: visitors from search, key events by source, top landing pages, and search queries with high impressions but low clicks. Ignore vanity numbers that do not lead to decisions.

A monthly 20 minute review:

1. How many enquiries, bookings or sales came from the website?
2. Which sources brought them?
3. Which pages did those visitors land on?
4. In Search Console, which queries are growing?
5. Which pages have many impressions but few clicks? Improve their titles and descriptions.
6. Any new indexing or mobile issues?

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and on custom systems I sometimes build simple dashboards that pull these numbers into one view, so owners do not need to log into several tools.

## Key takeaways

- Use Search Console plus one analytics tool, owned by the business.
- Track real actions, like enquiries and calls, as key events.
- Test every key event yourself before trusting the data.
- Tag links you control with UTM parameters, including QR codes.
- Review a handful of meaningful numbers once a month.

If you want analytics set up properly so you can see which parts of your website bring customers, [book a free call](/#book).
