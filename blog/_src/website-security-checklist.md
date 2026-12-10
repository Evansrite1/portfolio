title: Website Security Checklist for Small Business Owners
description: A practical website security checklist sorted by when to do each task: at launch, every month, every quarter and every year, plus who should own each one.
date: 2026-12-10
category: Websites
keywords: website security checklist, website security for small business, website for small business, website maintenance checklist, secure website, web app development, custom web application, admin panel development, api integration for website
faq: What should be on a website security checklist? || HTTPS on every page, two-factor login for every admin account, automatic updates or a monthly update routine, off-site backups with a tested restore, removed unused plugins and accounts, and uptime and login alerts. Those six cover most real-world attacks on small sites.
faq: How often should I check my website's security? || Do a short check every month (updates, users, backups) and a deeper review every quarter. Once a year, review who owns the domain and hosting, renew anything expiring and consider an outside audit.
faq: Can I do a website security check myself? || Yes, most of the checklist needs no coding. You can confirm HTTPS, review admin users, turn on two-factor login and check that backups exist. Leave code and server settings to your developer.
faq: Who is responsible for website security, me or my developer? || Both. Your developer is responsible for safe code and server setup, while you own the accounts, the people who have access and the decision to pay for updates and backups. Write down who owns each task so nothing falls between you.
---
A website security checklist is a short list of tasks, done at set times, that closes the gaps attackers use most: weak logins, outdated software, missing backups and forgotten accounts. The trick is not knowing the list, it is doing it on a schedule and knowing who owns each line.

I have written a broader guide to [cybersecurity for a small business website](/blog/cybersecurity-small-business-website/) that explains the common attacks. This article is the working version: a checklist you can print, sorted by timing, so you can tick boxes instead of worrying.

## Why does a small business website need a security checklist?

Because most website attacks are automated and repeat the same few tricks every day. A checklist turns security from a vague worry into routine work that takes minutes, and it stops tasks from quietly being skipped for months.

Without a list, security tends to happen only after a scare. With one, the boring jobs (updates, user reviews, backup tests) happen while nothing is wrong, which is exactly when they are cheapest.

## What should you check before a website goes live?

Before launch, confirm that every login is protected, the site runs only on HTTPS, backups are switched on and no test accounts or sample content are left behind. Launch is the easiest moment to get these right.

Work through this list with your developer on the last day before launch:

1. Every page loads over HTTPS, and plain HTTP redirects to it.
2. The admin login uses two-factor authentication, and no account is called "admin" or "test".
3. Demo content, test users and unused plugins or themes are deleted, not just switched off.
4. Contact and sign-up forms have spam protection and a limit on how often they can be sent.
5. Automatic backups are scheduled and stored somewhere other than the website's own server.
6. Error pages do not show technical details like file paths or database names.
7. API keys and passwords live in server settings, never in code that visitors can download.
8. The domain, hosting and any paid services are registered in the business's name.
9. Uptime monitoring is set up and alerts go to a phone someone actually checks.

If your site includes a client area or an admin panel, add one more: log in as an ordinary user and try to open a page meant for someone else. If it opens, stop the launch.

## Which website security tasks should you do every month?

Every month, apply updates, review who has access, confirm backups ran and glance at login alerts. This takes around half an hour for a typical small business site and catches most problems early.

- **Updates:** the platform, plugins, themes and code libraries. Read the notes for anything marked as a security fix and apply those first.
- **Users:** remove anyone who has left, downgrade anyone who no longer needs admin rights.
- **Backups:** open the backup tool and confirm the last few runs succeeded, not just that the schedule exists.
- **Alerts:** look at failed login counts and any new admin accounts you did not create.
- **Forms:** check the inbox your contact form sends to. A sudden flood of junk means the protection needs tightening.

Routine updates are a big part of what you pay for in ongoing website maintenance, so check that your care plan names them explicitly.

## What belongs on a quarterly security review?

Each quarter, test a full restore from backup, review third-party scripts and integrations, check security headers and SSL settings with free scanners, and look for pages or tools nobody uses any more.

A quarterly review is where you look for slow drift. Over three months, someone adds a chat widget, a marketing tag, a new form tool. Each one is another piece of code running on your site, and each one can collect data or break. Ask of every script: do we still use this, and who owns the account behind it?

This is also the time to restore a backup to a test copy of the site. A backup you have never restored is a guess. I go deeper on this in the guide to [data backup for small business](/blog/data-backup-small-business/).

## What should you review once a year?

Once a year, check who controls the domain, hosting and email, renew anything due to expire, review your privacy notice and consider an outside security audit, especially if the site takes payments or stores customer accounts.

Annual tasks are about ownership and paperwork, which are easy to forget because they rarely change. A domain that quietly expires, or that is registered to a former staff member, can take your website and email down at once.

## The checklist as a table

Print this, put names in the owner column, and keep it with your other business records.

| Task | When | Usual owner | Done when |
|---|---|---|---|
| HTTPS on every page | Launch, then quarterly | Developer | Padlock shows and HTTP redirects |
| Two-factor login on admin, email, domain, hosting | Launch, then when people join | Owner | Every account shows 2FA enabled |
| Remove unused plugins, themes, test users | Launch, then quarterly | Developer | List matches what is really used |
| Apply updates | Monthly | Developer | No pending security updates |
| Review users and roles | Monthly | Owner | Everyone listed still works with you |
| Confirm backups ran | Monthly | Developer | Recent successful runs visible |
| Test a full restore | Quarterly | Developer | Test copy runs from backup |
| Review third-party scripts | Quarterly | Owner and developer | Each script has a purpose and an owner |
| Scan headers and SSL setup | Quarterly | Developer | Free scanners show no major warnings |
| Check domain and hosting ownership | Yearly | Owner | In the business name, renewal on auto |
| Review privacy notice | Yearly | Owner | Matches what the site really collects |
| Outside audit | Yearly or after big changes | Specialist | Findings fixed and retested |

## How do the checks change for stores, portals and web apps?

The more a site does, the more the checklist grows. A brochure site mostly needs updates and backups. An online store, client portal or custom web application adds checks on payments, user permissions and APIs.

For stores, confirm that card details are handled entirely by your payment provider and never stored on your own server. For portals and any web app development project with logins, test access rules every time a feature changes. When I built [CareTRAC](/work/caretrac/), a client portal where builders and homeowners share progress, photos and approvals, the question "who can see which project" had to be answered by the server on every single request, not by hiding buttons.

If your site has an API integration for website features, such as bookings, payments or a CRM, add a line for each one: where is its key stored, who can change it, and when was it last rotated.

## Common mistakes with website security checklists

- **Ticking "backups on" without ever restoring one.** The schedule existing is not proof the files are usable.
- **One shared admin login.** You cannot remove one person's access without locking everyone out.
- **Updating only when something breaks.** By then the hole has been open for months.
- **No named owner.** "We" do updates usually means nobody does.
- **Keeping the list in someone's head.** Write it down, with dates.

## Key takeaways

- A website security checklist works only if each task has a time and a named owner.
- Launch is the cheapest moment to fix logins, HTTPS, backups and leftover test content.
- Monthly: updates, users, backups, alerts. Quarterly: restore test, scripts, scans.
- Yearly: domain and hosting ownership, privacy notice, and an outside review if you handle payments or accounts.
- Sites with logins, payments or APIs need extra checks on access rules and keys.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and security is part of every site and app I build. If you would like a second pair of eyes on your checklist, or help setting up the monthly routine, you can [book a free call](/#book).
