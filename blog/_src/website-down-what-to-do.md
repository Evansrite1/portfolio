title: Website Down? What to Do in the First 30 Minutes
description: Website down? A calm step by step guide: confirm the outage, check domain, DNS, hosting and SSL, read the error, and prevent it happening next time.
date: 2026-12-10
category: Guides
keywords: website down what to do, why is my website down, my website is not working, website not loading, check if website is down, domain expired website down, ssl certificate expired, dns not resolving, website maintenance cost for small business, website for small business owners, website developer for small business, hosting down
faq: How do I know if my website is down for everyone or just me? || Try it on your phone using mobile data instead of Wi-Fi, ask someone in another location, or use a public "is it down" checker. If it loads elsewhere, the problem is likely your network, browser or device.
faq: Why would my website suddenly stop working? || The most common causes are an expired domain, an expired SSL certificate, a hosting outage or unpaid hosting bill, a DNS change gone wrong, a failed update or plugin, or a hack.
faq: Who do I contact when my website is down? || Start with your hosting provider's status page and support. If the domain or DNS is the problem, contact your domain registrar. If a recent change broke the site, contact the developer who made it.
faq: How can I avoid my website going down? || Turn on auto-renew for your domain and hosting, use uptime monitoring with alerts, keep automatic backups, update carefully with a staging copy, and keep a list of every account and login in one secure place.
---
If your website is down, first confirm it is down for everyone, then check the domain, DNS, hosting and SSL certificate in that order, because those four cause most outages. Read the exact error message, since it usually points straight at the cause. Stay calm: most outages are fixed in minutes once you know where to look.

## Is the website down for everyone or just me?

Check from a different network before anything else. Many "outages" are a problem with one office network, one browser or one device.

Quick checks:

- Open the site on your phone using mobile data, not Wi-Fi
- Try a private browser window
- Ask a colleague or friend elsewhere to try
- Use a public website status checker

If it works elsewhere, clear your browser cache, restart your router, and check whether your office network or firewall is blocking it.

## What does the error message tell me?

The message on screen usually narrows the cause immediately. Take a screenshot before you do anything else.

| What you see | Likely cause | Who fixes it |
|---|---|---|
| "This site can't be reached" or "DNS_PROBE_FINISHED_NXDOMAIN" | Domain expired or DNS records wrong | Domain registrar or whoever manages DNS |
| Domain shows a parking page or ads | Domain expired | Registrar, renew urgently |
| "Your connection is not private" | SSL certificate expired or misconfigured | Host or developer |
| 500 Internal Server Error | Code or server error, often after an update | Developer or host |
| 502 or 504 Gateway error | Server overloaded or not responding | Host |
| 503 Service Unavailable | Maintenance or server overload | Host or developer |
| 403 Forbidden | Permissions or security block | Host or developer |
| White blank page | Fatal error, often a plugin or theme | Developer |
| "Account suspended" | Unpaid bill or policy issue | Host billing team |
| Strange content or redirects to spam | Possible hack | Developer, urgently |

## What should I check first, step by step?

Work through these in order. Each one takes a few minutes.

1. **Check the domain.** Log into your registrar and confirm the domain has not expired. Expired domains are one of the most common and most avoidable causes.
2. **Check DNS.** Has anyone changed DNS records recently, moved hosts, or changed nameservers? A wrong record sends visitors nowhere.
3. **Check the hosting status page.** Most hosts publish live status. If they have an outage, you wait for them.
4. **Check hosting billing.** Make sure the card on file did not expire and the account is not suspended.
5. **Check the SSL certificate.** Click the padlock area in the browser for the expiry date. Many hosts renew automatically, but it can fail.
6. **Think about recent changes.** An update, a new plugin, a code deployment or a settings change in the last 24 hours is a strong suspect.
7. **Check email from your host or registrar,** including spam, for warnings you may have missed.
8. **Contact the right person** with your screenshot, the time it started and any recent changes.

## What if a recent update broke the site?

Roll back. If you have a backup from before the change, restoring it is usually the fastest fix. On WordPress, a plugin or theme update is a common cause of a blank page or a 500 error. A developer can disable the faulty plugin through the server files even when the admin area will not load.

This is exactly why backups matter. My [website backup strategy](/blog/website-backup-strategy/) guide explains how to make sure you have one you can actually restore.

## What if the site has been hacked?

If you see spam content, unfamiliar redirects or a browser warning about harmful content, treat it as a security incident, not just downtime. Change passwords, keep evidence and follow a proper cleanup. My [hacked website recovery](/blog/hacked-website-recovery/) guide walks through it.

## What should I tell customers while it is down?

Keep it short and honest. Post a brief note on your social channels and Google Business Profile if the outage may last a while, and make sure your phone and email still reach you. If your email is on the same domain, check whether email is affected too, since domain and DNS problems can break email as well.

## How do I prevent the next outage?

Most outages are preventable with a little setup.

- **Auto-renew your domain and hosting** and keep the payment card up to date
- **Set up uptime monitoring** that alerts you by email or text within minutes. See [website uptime monitoring](/blog/website-uptime-monitoring/)
- **Keep automatic backups** stored off the server
- **Use a staging copy** for updates on important sites
- **Keep a single secure list** of your registrar, host, DNS provider, developer contacts and logins, ideally in a password manager
- **Make sure more than one person** in the business can access these accounts

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. The outages I see most are not dramatic attacks. They are expired domains, expired cards on hosting accounts and updates done on a live site without a backup.

## What information should I keep ready before anything goes wrong?

A single, secure "website emergency sheet". When the site is down, nobody wants to hunt for which company holds the domain or who the last developer was.

Keep these details in a password manager or a shared, secure note:

- Domain registrar name, login and renewal date
- Who manages DNS (registrar, host or a service like Cloudflare)
- Hosting provider, login, plan and support contact
- Where backups are stored and how to restore them
- Developer or agency contact details and their usual response times
- Email provider and admin login
- Payment cards linked to each service and their expiry dates

Review the sheet every six months. Out-of-date cards and forgotten logins cause more long outages than technical faults do.

## Key takeaways

- Confirm the site is down for everyone before panicking.
- Screenshot the error message; it usually points to the cause.
- Check domain, DNS, hosting and SSL first, in that order.
- Roll back recent changes using a backup when an update caused the outage.
- Auto-renewals, monitoring and backups prevent most outages.

If your site is down or keeps going down, [book a free call](/#book) and I will help you find the cause and set up a safety net.
