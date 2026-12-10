title: SSL Certificate Explained: Does Your Website Need One?
description: SSL certificate explained for business owners: what it does, why browsers say Not secure, free vs paid certificates, how to set it up and common HTTPS problems.
date: 2026-12-10
category: Websites
keywords: custom website hosting, custom website domain, set up a website for my business, website for small business owners, website maintenance cost for small business, website design tips for small business, custom small business website, website redesign for seo, website for small business
faq: Do I need an SSL certificate for a small business website? || Yes. Every business website should load over https. Without it, browsers warn visitors the site is not secure, forms send data unprotected, and you lose trust and some search visibility.
faq: Are free SSL certificates as secure as paid ones? || For encryption, yes. Free certificates from Let's Encrypt use the same strength of encryption as paid ones. Paid certificates mainly add organisation checks, warranties or support, which most small business sites do not need.
faq: Why does my website say Not secure even with SSL? || Usually because the page loads some images, scripts or fonts over plain http, called mixed content, or because the site is not redirecting http to https. An expired certificate or one that does not cover the www version can also cause warnings.
faq: Does SSL help SEO? || Google has said https is a ranking signal, though a light one. The bigger effect is indirect: visitors trust secure sites and leave fewer of them in a hurry when no warning appears.
---
An SSL certificate is a small digital file that lets your website use https, which encrypts the connection between your visitor's browser and your site and proves the site really belongs to your domain. Every business website needs one. Without it, browsers label your pages "Not secure", forms send information unprotected, and visitors lose confidence before they read a word.

## What does an SSL certificate actually do?

An SSL certificate does two jobs: it encrypts data travelling between the visitor and your website, and it confirms to the browser that the site is genuinely the domain it claims to be. That is what the padlock or https in the address bar represents.

Strictly speaking, modern certificates use TLS, the newer version of SSL, but almost everyone still says "SSL certificate". They mean the same thing in everyday use.

Encryption matters whenever someone:

- Fills in a contact or quote form
- Logs into an account or client portal
- Enters payment or personal details
- Simply browses, since their browsing can otherwise be read or altered on public Wi Fi

## Why does a browser say "Not secure"?

Browsers show "Not secure" when a page loads over plain http without a valid certificate, or when a secure page includes content loaded insecurely. It is a warning to visitors that the connection is not protected.

For a business, that warning is costly. A visitor about to send an enquiry sees "Not secure" next to your name and hesitates. Some browsers also warn more strongly when someone types into a form on an http page.

## What types of SSL certificates are there?

There are three main validation levels: domain validated (DV), organisation validated (OV) and extended validation (EV). All encrypt traffic equally; they differ in how much checking the certificate authority does about who owns the site.

| Type | What is checked | Typical cost | Good for |
|---|---|---|---|
| Domain validated (DV) | You control the domain | Often free (Let's Encrypt) or low cost | Most small business and brochure sites |
| Organisation validated (OV) | Domain plus basic company checks | Paid | Companies wanting organisation details in the certificate |
| Extended validation (EV) | Thorough legal and company checks | Paid, higher | Some banks and large organisations with policy requirements |
| Wildcard | Covers all subdomains (`*.yourdomain.com`) | Free or paid | Sites with many subdomains |

Modern browsers no longer show the company name prominently for EV certificates, so for most small businesses a free DV certificate is the sensible choice.

## Is a free SSL certificate good enough?

Yes, for nearly all small business websites. Free certificates from Let's Encrypt provide the same encryption strength as paid ones and are trusted by all major browsers.

Most good hosting providers, including modern platforms like Vercel and Netlify, issue and renew free certificates automatically. If your host charges a yearly fee just for a basic certificate, it is worth asking why.

## How do you add SSL to your website?

On most modern hosting, you turn SSL on in the control panel or it is switched on automatically once your domain points to the host. Then you make sure every visitor is sent to the https version.

The usual steps:

1. Point your domain to your hosting provider.
2. Enable SSL in the hosting dashboard, or confirm it was issued automatically.
3. Make sure the certificate covers both yourdomain.com and www.yourdomain.com.
4. Set up a permanent (301) redirect from http to https.
5. Update internal links, images and scripts to use https.
6. Update your website address in Google Search Console and analytics if needed.
7. Test pages in a browser and check for any padlock warnings.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and on new builds this is simply part of launch. It is on my [website launch checklist](/blog/website-launch-checklist/) for that reason.

## What are common SSL problems and how do you fix them?

The most common problems are mixed content, expired certificates, missing coverage for www or subdomains, and no redirect from http. Most are quick to fix once found.

- **Mixed content.** An https page loads an image or script over http. Fix by updating those links to https.
- **Expired certificate.** Usually automatic renewal failed. Fix the renewal and set up monitoring.
- **Wrong domain coverage.** The certificate covers one version of the domain but not the other. Reissue it to cover both.
- **No redirect.** Visitors can still reach the http version. Add a permanent redirect.
- **Old links in emails and ads.** Update them so visitors land on https directly.

## Does SSL make my website fully secure?

No. SSL protects data in transit and proves your domain identity, but it does not stop weak passwords, outdated plugins, vulnerable code or malware on the server. It is one essential layer, not the whole wall.

Other basics include strong passwords with two factor authentication, regular updates, backups, and careful handling of form input. My guide to [cybersecurity for small business websites](/blog/cybersecurity-small-business-website/) covers these layers.

## Does SSL affect SEO?

Yes, a little directly and more indirectly. Google uses https as a light ranking signal, and visitors are less likely to leave a site that shows no security warning.

When moving an existing site from http to https, redirect every old address properly so you do not lose search visibility. The same principles apply to any move, as explained in [website migration without losing SEO](/blog/website-migration-without-losing-seo/).

## How do you know when your certificate will expire?

Click the padlock in your browser and open the certificate details to see the expiry date, or check your hosting dashboard. Free certificates are short lived and renew automatically, so the real question is whether renewal is working.

Simple ways to stay safe:

- Confirm auto renewal is switched on in your hosting
- Use a free uptime monitor that also warns about expiring certificates
- Make sure renewal warnings go to an inbox someone reads
- Recheck after moving hosts or changing DNS, since renewals often break then

## Key takeaways

- An SSL certificate enables https, encrypting traffic and confirming your domain.
- Every business website needs one, or browsers will warn visitors.
- Free DV certificates are enough for most small businesses.
- Redirect http to https and fix mixed content after installing.
- SSL is one security layer; updates, passwords and backups still matter.

If your site shows "Not secure" or you are not sure your certificate renews correctly, [book a free call](/#book) and we can check it together.
