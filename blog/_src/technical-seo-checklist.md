title: Technical SEO Checklist for Small Business Websites
description: A technical SEO checklist for small business websites: crawling, indexing, sitemaps, redirects, canonicals, speed and structured data, explained step by step.
date: 2026-12-10
category: Guides
keywords: website redesign for seo, website redesign, website for small business owners, custom website, custom website development cost, website maintenance cost for small business, custom small business website, website developer for wordpress, business website design, website design tips for small business
faq: What is technical SEO? || Technical SEO is making sure search engines can find, crawl, understand and index your website without obstacles. It covers things like sitemaps, redirects, page speed, mobile usability, HTTPS and structured data, rather than the words on the page.
faq: How do I know if Google has indexed my website? || Use Google Search Console. The Pages report shows which pages are indexed and why others are not, and the URL Inspection tool checks any single page. Searching site:yourdomain.com gives only a rough idea.
faq: What is a canonical tag? || A canonical tag tells search engines which version of a page is the main one when similar or duplicate versions exist, such as pages with tracking parameters. It helps avoid duplicate content confusion.
faq: How often should I run a technical SEO check? || Check Search Console monthly for new errors, and run a fuller technical review after any redesign, migration, platform change or major new section. Small sites rarely need more than that.
---
A technical SEO checklist makes sure search engines can find, crawl, understand and index every important page on your website, and that nothing in the site's setup holds those pages back. It is the foundation under your content: great pages will not rank if Google cannot reach them or sees five confusing versions of each. This checklist is written for small business owners, with checks you can do yourself and points to hand to your developer.

## What does technical SEO cover?

Technical SEO covers how search engines access and interpret your site: crawling, indexing, site structure, redirects, duplicates, speed, mobile usability, security and structured data. It is about the plumbing, not the words.

Think of it in three layers:

- **Access:** can search engines reach your pages?
- **Understanding:** can they tell what each page is, and which version is the main one?
- **Experience:** does the page load fast, work on mobile and stay secure?

## Can search engines crawl and index your site?

Check that your important pages return a normal status, are not blocked by robots.txt or a noindex tag, and appear as indexed in Google Search Console. Accidental blocking is surprisingly common after redesigns.

1. Verify your site in Google Search Console (and Bing Webmaster Tools).
2. Open the Pages report and look at "Why pages aren't indexed".
3. Visit yourdomain.com/robots.txt and make sure it does not block important sections.
4. Check key pages do not carry a noindex tag left over from development.
5. Use URL Inspection on your homepage and main service pages.
6. Make sure pages load content as real HTML, not only after heavy JavaScript runs, or confirm Google renders them correctly.

## Is your XML sitemap correct?

Your XML sitemap should list every page you want indexed, only those pages, with their final addresses, and be submitted in Search Console. It helps search engines discover pages, especially on newer sites with few links.

Sitemap checks:

- It exists, usually at yourdomain.com/sitemap.xml
- It lists only live, indexable pages (no redirects, no 404s, no noindex pages)
- It updates automatically when you add or remove pages
- It is submitted in Search Console and shows no errors
- It is referenced in robots.txt

## Are redirects and status codes healthy?

Old addresses should permanently redirect (301) to the closest matching new page, there should be no redirect chains, and broken internal links should be fixed. Each broken or chained link wastes visitors and crawl effort.

| Status | Meaning | What to do |
|---|---|---|
| 200 | Page works | Nothing; this is what you want |
| 301 | Permanent redirect | Use for moved pages; update internal links to the final URL |
| 302 | Temporary redirect | Use only for genuinely temporary moves |
| 404 | Not found | Redirect if a similar page exists; otherwise keep a helpful 404 page |
| 410 | Gone permanently | Use for content deliberately removed with no replacement |
| 500 range | Server error | Fix urgently; check hosting and code |

Run a crawl with a tool such as Screaming Frog (free for small sites) to list broken links, redirect chains and missing titles in one go.

## Does each page have one clear version?

Each page should be reachable at one main address, with every other version redirecting to it or pointing to it with a canonical tag. Duplicates split signals and confuse search engines.

Common duplicate sources:

- http and https versions both loading
- www and non www both loading
- Trailing slash and no trailing slash both loading
- Tracking parameters creating new URLs
- Printer versions or filter pages on stores

Pick one version, redirect the rest, and add a self referencing canonical tag on each page.

## Are titles, headings and descriptions in place?

Every indexable page should have a unique title tag, a unique meta description, one main H1 heading, and a logical heading structure. These are partly content tasks, but missing or duplicated ones are a technical problem to find and fix.

- Titles roughly 50 to 60 characters, with the main topic near the start
- Descriptions that summarise the page and invite a click
- One H1 per page, matching the page's purpose
- H2 and H3 headings in order, not chosen for size

## Is the site fast, mobile friendly and secure?

The site should load quickly, pass Core Web Vitals where possible, work well on phones, and run entirely on HTTPS. These affect both rankings and whether visitors stay.

Core Web Vitals in plain words:

- **Largest Contentful Paint (LCP):** how fast the main content appears.
- **Interaction to Next Paint (INP):** how quickly the page responds to taps and clicks.
- **Cumulative Layout Shift (CLS):** how much things jump around while loading.

Check them in PageSpeed Insights and the Core Web Vitals report in Search Console. My guide to [website speed and SEO basics](/blog/website-speed-seo-basics/) explains how to improve them, and [SSL certificate explained](/blog/ssl-certificate-explained/) covers HTTPS.

## Is structured data set up?

Structured data is code that describes your business and content in a format search engines understand, such as your business type, address, opening hours, articles and FAQs. It can make you eligible for richer search results.

Test it with Google's Rich Results Test and the Schema Markup Validator. I explain which types matter in [schema markup for small businesses](/blog/schema-markup-small-business/).

## Is your site structure easy to follow?

Important pages should be reachable within about three clicks from the homepage, linked from menus and related pages, with descriptive link text. Pages with no internal links pointing to them (orphan pages) are easy for search engines to overlook.

Also check:

- Breadcrumbs on deeper pages
- Related links between services and articles
- Clean, readable URLs such as /services/roof-repair/

## Key takeaways

- Technical SEO makes sure search engines can reach and understand your pages.
- Use Search Console to find indexing problems before guessing.
- Keep one version of every page and redirect old addresses properly.
- Maintain an accurate sitemap and fix broken links and chains.
- Speed, mobile usability, HTTPS and structured data support everything else.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. If you want a technical SEO check on your site, or fixes after a redesign went wrong, [book a free call](/#book).
