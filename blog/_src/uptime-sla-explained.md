title: Uptime and SLA Explained: What 99.9% Really Means
description: Uptime and SLAs explained: what 99%, 99.9% and 99.99% mean in real downtime, what an SLA should include, how credits work and how to monitor your own site.
date: 2026-12-10
category: Apps and systems
keywords: uptime sla explained, what is an sla, service level agreement, 99.9 uptime, uptime monitoring, website downtime, hosting sla, website maintenance cost for small business, saas development, web app development, custom web application, hire full stack developer
faq: What does 99.9% uptime mean? || It means the service may be unavailable for up to about 0.1 percent of the time: roughly 43 minutes a month or almost 9 hours a year. The fine print decides what counts as downtime and how it is measured.
faq: What is an SLA? || A service level agreement (SLA) is a written commitment from a supplier about the level of service, such as uptime, support response times and what happens if they miss the target, usually service credits.
faq: Does an SLA guarantee my site will not go down? || No. An SLA sets a target and a remedy, usually a partial refund as credits. It does not prevent outages or cover your lost sales, so you still need monitoring, backups and a recovery plan.
faq: What uptime does a small business website need? || Most small business sites are well served by hosting that targets 99.9 percent. Stores, booking systems and client portals that lose money or trust when down may justify higher targets and stronger monitoring.
---
Uptime is the percentage of time a website or service is available, and an SLA (service level agreement) is a supplier's written promise about that availability and what they will give you if they miss it. A 99.9% uptime SLA allows about 43 minutes of downtime a month, while 99.99% allows about 4 minutes. The difference between those small-looking numbers is large in both engineering effort and cost.

This guide explains what the numbers mean, what to look for in an SLA, and what you should do on your side regardless of what any supplier promises.

## What does each uptime percentage mean in real downtime?

Each extra "nine" cuts allowed downtime by a factor of ten. Here is what common uptime targets allow, using an average month and a year:

| Uptime | Allowed downtime per month | Allowed downtime per year |
|---|---|---|
| 99% | About 7 hours 18 minutes | About 3 days 15 hours |
| 99.5% | About 3 hours 39 minutes | About 1 day 20 hours |
| 99.9% | About 43 minutes | About 8 hours 46 minutes |
| 99.95% | About 22 minutes | About 4 hours 23 minutes |
| 99.99% | About 4 minutes 23 seconds | About 53 minutes |

For context, 99.99% means a single half-hour outage would blow the whole year's budget. Achieving that needs redundant systems, automatic failover and people on call, which is why it costs far more than 99.9%.

## What is an SLA, and what should it include?

An SLA is the part of a contract that defines measurable service levels and remedies. A useful SLA states the uptime target, how it is measured, what is excluded, support response times, how to claim compensation and what that compensation is.

Check that an SLA covers:

1. **The target:** for example 99.9% monthly availability.
2. **The measurement:** from where, how often, and what counts as "down" (fully unreachable, or also very slow or partly broken?).
3. **Exclusions:** scheduled maintenance, problems caused by you, outages in third-party services, attacks.
4. **Support response times:** how quickly they respond to an urgent problem, and through which channel.
5. **Remedies:** usually service credits as a percentage of the monthly fee.
6. **How to claim:** many SLAs require you to request credits within a set period, with evidence.
7. **Reporting:** whether you get monthly availability reports.

## Why is an SLA not the same as reliability?

Because the remedy is usually a small credit on your bill, not compensation for your lost sales or reputation. A supplier can miss an SLA and refund a fraction of a monthly fee while your business loses a day of orders.

An SLA is a useful signal of how seriously a supplier takes availability, and it gives you leverage. But your reliability comes from design choices: good hosting, backups, monitoring, a tested recovery process and someone responsible for responding.

## What uptime does a small business website or app need?

Most small business websites are well served by 99.9% hosting. Online stores, booking systems and client portals, where downtime directly loses money or trust, deserve closer monitoring and faster response, and sometimes higher targets.

Ask yourself:

- What does an hour of downtime cost us in sales, bookings or support calls?
- When are our busiest hours, and could maintenance avoid them?
- Do customers rely on the system to do their own work, as with a client portal or SaaS product?
- Which parts must stay up (checkout, login) and which can wait (blog, about page)?

If your business is building a SaaS product, you may also need to offer an SLA to your own customers. Never promise a higher uptime than the services underneath you provide, because your SLA is limited by the weakest link.

## How does your uptime depend on other services?

Your site's availability depends on every service it needs to work: hosting, database, domain DNS, payment provider, email service and any API it calls. If any one fails, your site can appear down even when your hosting is fine.

| Dependency | If it fails | Ways to reduce impact |
|---|---|---|
| Hosting | Site unreachable | Reputable host, quick redeploy elsewhere |
| Database | Logins and dynamic pages fail | Managed database with backups and failover |
| DNS | Domain does not resolve | Reliable DNS provider, correct settings |
| Payment provider | Checkout fails | Clear error message, retry, alternative method |
| Email service | Confirmations not sent | Queue and retry, alerts on failure |
| Third-party APIs | Features break | Timeouts, graceful fallbacks, cached data |

## How do you monitor uptime yourself?

Use an external uptime monitor that checks your site every minute or few minutes from several locations and alerts you by phone, email or chat when it fails. Many services offer free or low-cost plans that are enough for a small business.

A simple setup:

1. Monitor the home page and one page that uses the database, such as login or search.
2. For stores, monitor the checkout page or a health check that tests the payment connection.
3. Send alerts to at least two people, through a channel they actually notice.
4. Keep a log of incidents: when, how long, why, and what was fixed.
5. Review the log monthly. Repeated short outages often reveal a deeper problem.

Instant alerts work for sales too. On the [Common Ground Engineering site](/work/cge/), the team gets a Telegram message the moment someone books a call; the same idea, applied to downtime, means you hear about a problem before customers start calling.

## What should you agree with your developer?

If a developer or agency maintains your site, agree in writing who monitors it, how fast they respond to outages, what hours they cover and how incidents are reported. This is part of what ongoing website maintenance cost for small business sites should cover.

Back that agreement with a [disaster recovery plan](/blog/disaster-recovery-plan/) that says how long recovery should take for each system, and test it.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. When I hand over a site or app, I want the client to know exactly how they will hear about an outage and who will fix it.

## Key takeaways

- 99.9% uptime allows about 43 minutes of downtime a month; 99.99% allows about 4.
- Read the SLA's measurement method, exclusions and claim process, not just the headline number.
- SLA credits rarely cover your real losses, so design for reliability yourself.
- Your uptime depends on every service your site relies on.
- Set up external monitoring with alerts to at least two people.

If you want help setting up monitoring or agreeing a sensible service level for your site or app, [book a free call](/#book).
