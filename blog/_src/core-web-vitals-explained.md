title: Core Web Vitals Explained for Business Owners
description: Core Web Vitals explained in plain words: what LCP, INP and CLS measure, the target numbers, how to check your site for free, and fixes for each score.
date: 2026-12-10
category: Guides
keywords: core web vitals explained, what are core web vitals, core web vitals for small business, largest contentful paint, interaction to next paint, cumulative layout shift, how to improve core web vitals, core web vitals seo, website redesign for seo, website design tips for small business, website for small business owners, small business website design, website speed
faq: What are Core Web Vitals? || They are three measurements Google uses to judge page experience: Largest Contentful Paint for loading speed, Interaction to Next Paint for responsiveness, and Cumulative Layout Shift for visual stability.
faq: What are good Core Web Vitals scores? || Google's published thresholds for a good score are Largest Contentful Paint within 2.5 seconds, Interaction to Next Paint of 200 milliseconds or less, and Cumulative Layout Shift of 0.1 or less, measured for at least 75 percent of visits.
faq: Do Core Web Vitals affect Google rankings? || They are part of Google's page experience signals, so they can play a role, but relevant, helpful content matters much more. Think of good vitals as removing a disadvantage and improving conversions, not as a shortcut to page one.
faq: Why is my PageSpeed score different from my Core Web Vitals? || The PageSpeed score comes from a lab test on a simulated device, while Core Web Vitals field data comes from real Chrome users over the past 28 days. Field data is what Google uses for page experience, so focus on it when available.
---
Core Web Vitals are three measurements Google uses to judge how a page feels to real visitors: how fast the main content loads, how quickly the page responds when someone taps, and whether things jump around while loading. They matter because slow, jumpy pages lose customers, and because Google uses them as part of its page experience signals. Here is what each one means and how to improve it.

## What are the three Core Web Vitals?

Largest Contentful Paint (LCP) measures loading, Interaction to Next Paint (INP) measures responsiveness, and Cumulative Layout Shift (CLS) measures visual stability. INP replaced an older metric, First Input Delay, in March 2024.

| Metric | What it measures | Good | Needs improvement | Poor |
|---|---|---|---|---|
| LCP | Time until the biggest visible element (often a hero image or headline) appears | 2.5 s or less | Up to 4 s | Over 4 s |
| INP | Delay between a tap or click and the page visibly responding | 200 ms or less | Up to 500 ms | Over 500 ms |
| CLS | How much content shifts unexpectedly while the page loads | 0.1 or less | Up to 0.25 | Over 0.25 |

Google judges a page on the 75th percentile of visits, which means at least three out of four visits need a good experience for the page to pass.

## How do I check my Core Web Vitals for free?

Use Google PageSpeed Insights for individual pages and Google Search Console for your whole site.

1. Open PageSpeed Insights and enter your most important page.
2. Look at the top section, "Discover what your real users are experiencing". This is field data from real Chrome users. If your site has too little traffic, this section may be missing.
3. Look at the lab results below for a diagnosis of what is slow.
4. In Search Console, open the Core Web Vitals report to see which groups of pages pass or fail on mobile and desktop.
5. Check mobile first. Most small business visitors arrive on phones.

For the wider basics of speed and search, my [website speed and SEO basics](/blog/website-speed-seo-basics/) guide is a good companion to this one.

## How do I improve Largest Contentful Paint?

Make the main content arrive and appear sooner. On most business sites, the LCP element is the hero image or the main heading.

Common fixes:

- **Faster server response,** through better hosting or caching
- **Smaller hero images** in modern formats such as WebP or AVIF, sized for the screen
- **Do not lazy-load the hero image;** let it load immediately, and consider preloading it
- **Fewer render-blocking files,** such as large CSS files and scripts in the page head
- **Avoid fading in the main headline** with slow animations
- **Use a CDN** so files come from near the visitor

## How do I improve Interaction to Next Paint?

Reduce the amount of JavaScript running when people tap and type. Poor INP usually means the browser is busy running scripts and cannot respond.

Common fixes:

- **Remove unused third-party scripts:** chat widgets, trackers, pop-ups and social feeds you no longer need
- **Delay non-essential scripts** until after the page is usable
- **Break up long tasks** in custom code so the browser can respond in between
- **Lighter page builders and themes,** which often ship large amounts of JavaScript
- **Simplify heavy menus, sliders and filters**

## How do I improve Cumulative Layout Shift?

Reserve space for everything before it loads, so nothing pushes content around.

Common fixes:

- **Set width and height on images and videos**
- **Reserve space for ads, embeds and banners**
- **Avoid inserting cookie bars or promo banners above content** after the page appears
- **Load web fonts sensibly** so text does not jump when the font swaps
- **Do not add content above what the visitor is reading** unless they asked for it

## Which platforms make Core Web Vitals harder?

Any platform can pass or fail. Heavy themes, page builders and many plugins or apps make it harder. On WordPress, see how to [fix a slow WordPress site](/blog/fix-slow-wordpress-site/). On Shopify, storefront apps are often the culprit.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. When I build custom sites, I treat these three numbers as part of the brief, because it is much easier to build a fast page than to rescue a slow one later.

## Do Core Web Vitals really affect rankings?

They are one of many signals, and content relevance outweighs them. A brilliant page with average vitals will usually beat a fast page with thin content. But between two similar pages, a better experience can help, and faster pages tend to convert more visitors into enquiries and sales. That second effect is often worth more than the ranking one.

## A simple improvement plan

1. Pick your five most important pages.
2. Record field data for each from PageSpeed Insights or Search Console.
3. Fix the worst metric first, using the lists above.
4. Re-test with the lab tool after each change.
5. Wait for field data to update, which takes up to 28 days.
6. Add a monthly check to your routine.

## What does a typical small business fix look like?

Often a handful of changes on the home page and main service page. On many small business sites, the problems are predictable.

A common case: the hero image is a large photo straight from a camera, a chat widget and two tracking scripts load before anything else, and a cookie banner slides in from the top and pushes the page down. LCP is slow because of the image, INP suffers because of the scripts, and CLS fails because of the banner.

The fixes are just as predictable: resize and convert the hero image and let it load first, delay the chat widget until after the page is usable, remove the unused tracking script, and show the cookie banner as an overlay at the bottom instead of pushing content. None of that changes the design visitors see, yet together those changes can move a page from failing to passing once the field data catches up.

## Key takeaways

- Core Web Vitals are LCP (loading), INP (responsiveness) and CLS (stability).
- Good means LCP within 2.5 s, INP 200 ms or less, CLS 0.1 or less, for 75 percent of visits.
- Field data from real users matters more than the lab score.
- Most fixes involve lighter images, fewer scripts and reserved space for content.
- Vitals help rankings a little and conversions a lot.

If your site is failing Core Web Vitals and you are not sure why, [book a free call](/#book) and we can look at your report together.
