title: How to Fix a Slow WordPress Site, Step by Step
description: How to fix a slow WordPress site: measure first, then fix hosting, caching, images, plugins, themes and the database in the order that gives the biggest gains.
date: 2026-12-10
category: Guides
keywords: fix slow wordpress site, why is my wordpress site so slow, speed up wordpress, wordpress speed optimization, wordpress caching, wordpress image optimization, wordpress hosting speed, website developer for wordpress, hire a wordpress developer, hire freelance wordpress developer, website redesign for seo, wordpress website redesign cost, website maintenance cost for small business
faq: Why is my WordPress site so slow? || The usual causes are slow hosting, no page caching, oversized images, heavy page builders or themes, too many plugins loading scripts on every page, and an outdated PHP version. Most slow sites have two or three of these at once.
faq: What is the fastest way to speed up WordPress? || Turn on proper page caching and compress your images. Those two steps often give the biggest improvement for the least effort, especially on sites with large photos.
faq: Will changing hosting make WordPress faster? || Often, yes. If the server takes a long time to start responding, no plugin can fix that. Moving from crowded budget hosting to a good managed or well configured host can make a clear difference.
faq: Do I need to rebuild my WordPress site to make it fast? || Not usually. Most sites can be made much faster by fixing hosting, caching, images and plugins. A rebuild makes sense when a heavy theme or page builder is the core problem and every page depends on it.
---
To fix a slow WordPress site, measure it first, then work through hosting, caching, images, plugins, theme and database in that order, re-testing after each change. Most slow sites have two or three of these problems at once, and the first two fixes usually give the biggest gains. Here is the exact order I use.

## Why is my WordPress site so slow?

Usually because of slow hosting, missing caching, huge images, or heavy themes and plugins loading code on every page. Rarely is it one dramatic cause; it is several small ones adding up.

A slow site costs you twice: visitors leave before it loads, and Google's page experience signals, measured as [Core Web Vitals](/blog/core-web-vitals-explained/), suffer.

## How do I measure WordPress speed properly?

Use Google PageSpeed Insights on your three most important pages (often home, a key service or product, and contact or checkout), on mobile.

Write down:

- The field data section, if shown, which reflects real visitors
- Largest Contentful Paint (how fast the main content appears)
- Time to First Byte (how fast the server starts responding)
- The list of opportunities and diagnostics

Test from a real phone on mobile data too. Your office Wi-Fi and fast laptop hide problems your customers feel.

## Which fixes give the biggest speed gains?

Here is the order I follow, with the typical effort involved.

| Fix | Typical impact | Effort |
|---|---|---|
| Page caching | High | Low |
| Image compression and sizing | High on photo-heavy sites | Low to medium |
| Better hosting and current PHP | High if the server is slow | Medium |
| Removing heavy or duplicate plugins | Medium to high | Medium |
| Replacing a heavy theme or page builder | High | High |
| Database cleanup | Low to medium | Low |
| CDN for static files | Medium, more for global visitors | Low |
| Deferring scripts and trimming fonts | Medium | Medium |

## The step by step fix

Back up the site first. Use a staging copy for anything beyond caching and images.

1. **Check server response time.** If Time to First Byte is consistently slow even on simple pages, the host is the bottleneck. Ask your host for the PHP version (use a current supported one) and whether you are on overcrowded shared hosting.
2. **Turn on page caching.** Many hosts include it; otherwise use one reputable caching plugin such as WP Rocket, LiteSpeed Cache (on LiteSpeed servers) or W3 Total Cache. Use only one.
3. **Fix images.** Resize photos to the size they display at, convert them to WebP or AVIF, and compress existing uploads with an optimisation plugin or your host's tools. Lazy-load images below the fold, but not the main hero image.
4. **Audit plugins.** Remove inactive ones, merge duplicates, and test whether any single plugin is slowing every page. My guide to [too many WordPress plugins](/blog/too-many-wordpress-plugins/) walks through this safely.
5. **Look at the theme and page builder.** Some builders load large amounts of CSS and JavaScript on every page. If the theme is the main weight, consider a lighter theme or rebuilding key pages with the block editor.
6. **Trim fonts and scripts.** Use one or two font families, host them locally where possible, and remove tracking scripts nobody reads.
7. **Add a CDN.** A content delivery network serves images and files from locations near each visitor. Cloudflare's free plan is a common starting point.
8. **Clean the database.** Remove old post revisions, spam comments and expired temporary data with a reputable cleanup tool, after a backup.
9. **Re-test after each step** and write down the result, so you know what actually helped.

## How does hosting affect WordPress speed?

Hosting decides how quickly your server starts working on each request. If that first response is slow, every page is slow, no matter how well optimised the front end is.

Signs your host is the problem:

- Slow response times even on a plain text page
- The admin area is sluggish at all hours
- Speed drops sharply at busy times
- An old PHP version that you cannot upgrade

Moving to a better host is usually less work than people fear: most good hosts offer free migration.

## What about WooCommerce stores?

Stores need extra care, because cart, checkout and account pages cannot be fully cached. Make sure your caching tool excludes those pages, keep product images lean, avoid loading cart scripts on every non-shop page where possible, and choose hosting sized for a store, not a blog. See my [WooCommerce guide](/blog/woocommerce-guide/) for more.

## When should I stop optimising and rebuild?

When the theme or page builder is the core problem and every page depends on it, or when you spend more each year patching speed than a cleaner rebuild would cost.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. I always try the fixes above first, because most sites do not need a rebuild. But when a site is built on a heavy builder with dozens of add-ons, a lean rebuild is sometimes the cheaper path over two or three years.

## What mistakes should I avoid?

- **Installing several speed plugins at once.** They conflict and can break the site.
- **Chasing a perfect 100 score.** Aim for good real-world speed, not a number.
- **Lazy-loading the main hero image,** which makes the page feel slower.
- **Caching checkout or account pages,** which shows customers the wrong data.
- **Skipping backups** before database cleanups or theme changes.

## How do I keep it fast once it is fixed?

Speed decays unless someone protects it. New plugins, bigger images and extra tracking scripts creep back in over months.

Simple habits keep the gains:

- Resize and compress every image before uploading, or let an optimisation tool do it automatically.
- Test page speed before and after installing any new plugin.
- Review tracking and marketing scripts every quarter and remove the ones nobody uses.
- Keep PHP and WordPress current, with a backup before each update.
- Re-run PageSpeed Insights on your key pages monthly and note the numbers.

## Key takeaways

- Measure first on mobile, on your most important pages.
- Caching and image fixes usually give the biggest gains for the least effort.
- Slow server response means fix hosting before anything else.
- Audit plugins and heavy themes, one change at a time.
- Rebuild only when the theme or builder itself is the bottleneck.

If your WordPress site is slow and you want a second pair of eyes, [book a free call](/#book) and I will point you to the fixes that matter most.
