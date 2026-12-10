title: Website Security Audit: What It Covers and How to Start
description: What a website security audit checks, a one-hour self-audit any owner can run with free tools, what a professional audit adds, and how to plan the fixes.
date: 2026-12-10
category: Websites
keywords: website security audit, website security check, security audit for small business, website audit, website for small business, wordpress security, hire a wordpress developer, custom web application, api integration for website, admin panel development
faq: What is a website security audit? || A website security audit is a structured review of a site's setup, software, accounts, code and data handling to find weaknesses and rank them by risk. It produces a list of issues and a plan to fix them.
faq: Can I audit my own website's security? || You can run a useful first pass yourself: check HTTPS, security headers, admin users, plugins, backups and domain ownership using free tools and your admin panels. Code review and deeper testing need a developer or security professional.
faq: How long does a website security audit take? || A self-audit of a small site can take about an hour. A professional audit of a simple site may take a day or two, while a web app with logins, roles and APIs takes longer because every permission must be checked.
faq: What is the difference between a security audit and a penetration test? || An audit reviews configuration, accounts, code and processes broadly, often with access to the admin side. A penetration test is a focused simulated attack. Many businesses start with an audit, fix the basics, then pen test higher-risk apps.
---
A website security audit is a structured review of your site's hosting, software, accounts, code and data handling that finds weaknesses and ranks them by how much harm they could cause. Its output is not a pass or fail grade but a prioritised list of fixes, so you know what to do first.

Many owners can do a useful first audit in about an hour with free tools and their own admin panels. This guide shows you how, then explains what a professional audit adds.

## What does a website security audit check?

A thorough audit covers six areas: ownership and accounts, the connection (HTTPS and headers), software and updates, code and permissions, data handling, and backups and monitoring. Weakness in any one area can undo the others.

| Area | Example questions |
|---|---|
| Ownership and accounts | Who controls the domain, hosting and admin? Is 2FA on? Are old users removed? |
| Connection | Is HTTPS forced everywhere? Are security headers set? Is the certificate setup current? |
| Software | Are the platform, plugins, themes and libraries current and still supported? |
| Code and permissions | Are inputs validated? Are permissions checked on the server? Are secrets kept out of code? |
| Data | What personal data is collected, where is it stored, who can see it, when is it deleted? |
| Backups and monitoring | Are backups off-site and tested? Are uptime and login alerts in place? |

## How do you run a one-hour website security self-audit?

Work through the free checks below in order, noting each finding in a simple table. You do not need to fix anything during the audit; the goal is an honest list.

1. **Check HTTPS.** Visit your site with "http://" typed at the start. It should redirect to "https://". Click the padlock and check the certificate is valid.
2. **Scan the SSL setup.** Free tools such as Qualys SSL Labs grade your server's HTTPS configuration. Note anything below a strong grade.
3. **Scan security headers.** Free scanners like Mozilla Observatory or securityheaders.com list missing headers that help browsers protect visitors. Missing headers are common and usually quick for a developer to add.
4. **Review admin users.** Open the user list in your website admin. Remove anyone who has left, and note anyone with more rights than they need.
5. **Check two-factor login** on the website admin, hosting, domain registrar and email.
6. **List plugins, themes or extensions.** Note any that are inactive, outdated, or no longer maintained by their author.
7. **Check Google Search Console.** The Security issues report tells you if Google has detected hacked content or malware on your site.
8. **Check backups.** Find the latest backup, its date and where it is stored. Note whether a restore has ever been tested.
9. **Check domain and hosting ownership.** Confirm both are in the business's name with auto-renew on.
10. **Look at your forms.** What data do they collect? Is any of it unnecessary?

Only run scans against sites you own or have permission to test. The tools above are passive checks of public settings, which is why they are safe and widely used.

## What does a professional website security audit add?

A professional audit reviews the code and server configuration directly, tests permissions as different users, checks how data flows through integrations, and explains the real-world risk of each finding. It catches the problems that free scanners cannot see.

For a site built on a platform like WordPress, that often means checking plugin quality, file permissions and admin hardening, which is a good reason to hire a WordPress developer who treats security as part of the job. For a custom web application, it means reviewing how logins, sessions, roles and APIs are built.

Typical deeper checks:

- Can a logged-in user reach another user's records by changing an ID?
- Are admin panel actions protected by role checks on the server?
- Are API keys or passwords visible in the site's code or public files?
- Is user input cleaned before reaching the database or the page?
- Are error messages leaking technical details?
- Are third-party scripts loading from trusted sources only?
- Does every API integration for website features (bookings, payments, CRM) store its keys safely?

## How do you prioritise audit findings?

Rank each finding by how likely it is to be exploited and how much harm it would cause, then fix the high-likelihood, high-harm items first. A missing header is real but rarely urgent; an admin account without 2FA is urgent.

A simple severity guide:

- **Critical:** exposes customer data or admin access now (for example, an unprotected admin page or leaked key). Fix today.
- **High:** a known flaw in outdated software, no 2FA on admin, no working backups. Fix this week.
- **Medium:** missing security headers, over-privileged users, weak form protection. Fix this month.
- **Low:** best-practice improvements with limited direct risk. Schedule them.

## What should an audit report look like?

A good report has a one-page summary in plain language, a table of findings with severity and owner, and technical notes for the developer. If you cannot tell what to do next from the summary, the report is not finished.

Use columns like: finding, where, severity, risk in one sentence, fix, owner, due date, status. Keep the report and repeat the audit after major changes or at least once a year. Your recurring tasks then go into a routine like the one in my [website security checklist](/blog/website-security-checklist/).

## When should you get a website security audit?

Get one before launching a new site or app, after a security incident, before a redesign or platform move, when you take over a site built by someone else, and at least yearly if you handle payments or customer accounts.

Inherited sites are the most common case I see. A business changes developers and nobody knows which plugins matter, who has admin access or where backups go. An audit is the cheapest way to find out what you actually own. If the audit shows deeper testing is needed, my guide to [penetration testing for small business](/blog/penetration-testing-small-business/) explains the next step.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and auditing inherited sites before changing anything is part of how I start any takeover project.

## Key takeaways

- A website security audit produces a ranked list of fixes, not a grade.
- An owner can run a useful one-hour self-audit with free scanners and admin panels.
- Professional audits add code review, permission testing and integration checks.
- Fix by severity: data exposure and admin access first, best-practice tweaks last.
- Audit before launches, after incidents, when inheriting a site and at least yearly for higher-risk sites.

If you would like an audit of your website or web app, or help working through a report you already have, [book a free call](/#book).
