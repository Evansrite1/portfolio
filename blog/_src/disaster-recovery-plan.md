title: Disaster Recovery Plan for Small Business: A Template
description: How to write a disaster recovery plan for a small business: RTO and RPO in plain words, ranking systems, a one-page template and how to test it with a drill.
date: 2026-12-10
category: Guides
keywords: disaster recovery plan, disaster recovery plan for small business, business continuity plan, rto and rpo, it disaster recovery, backup and recovery, website downtime, custom web application, web app development, website maintenance cost for small business
faq: What is a disaster recovery plan? || A disaster recovery plan is a written guide for getting your critical systems and data back after a serious disruption, such as a cyberattack, hardware failure, data loss or outage, including who does what and in what order.
faq: What are RTO and RPO? || RTO (recovery time objective) is the longest a system can be down before the harm is unacceptable. RPO (recovery point objective) is how much recent data you can afford to lose, measured in time. They set how fast and how often you must back up and recover.
faq: What is the difference between disaster recovery and business continuity? || Disaster recovery focuses on restoring IT systems and data. Business continuity is broader: how the whole business keeps serving customers during a disruption, including people, premises, suppliers and communication.
faq: How often should a disaster recovery plan be tested? || At least once a year with a tabletop walk-through, plus regular restore tests of backups. Update the plan after any major system change, new supplier or real incident.
---
A disaster recovery plan is a short written guide that tells your team how to get critical systems and data back after a serious disruption, such as ransomware, a failed server, a hosting outage or an accidentally deleted database: what to restore first, who does it, how long it should take, and who to tell. For a small business, a clear two or three page plan beats a thick binder nobody reads.

The plan exists to answer questions in advance, because during an incident everyone is stressed, systems may be down and the person who knows the answers may be unreachable.

## Why does a small business need a disaster recovery plan?

Because recovering without a plan is slow, chaotic and expensive. A plan turns hours of confusion into a checklist, and it reveals gaps, like backups that cannot be restored quickly, while you still have time to fix them.

Common disasters for small businesses are not dramatic:

- A website update breaks the database.
- A staff laptop with the only copy of important files is stolen.
- Ransomware encrypts the shared drive.
- The hosting provider has a long outage.
- A domain expires and takes the website and email offline.
- An admin deletes records by mistake.

## What are RTO and RPO, in plain words?

RTO, the recovery time objective, is how long a system can be down before the damage becomes unacceptable. RPO, the recovery point objective, is how much recent data you can afford to lose. Together they decide how you back up and how quickly you must be able to restore.

Examples:

- An online store that loses sales every minute might set an RTO of 4 hours and an RPO of 15 minutes.
- A brochure website might accept an RTO of 2 days and an RPO of 1 week, because content rarely changes.
- Accounting data might tolerate a day of downtime but almost no data loss.

Lower numbers cost more: faster recovery and smaller data loss need better backups, standby systems or both. Setting them honestly, system by system, keeps you from overspending on unimportant systems and underspending on vital ones.

## How do you decide which systems to recover first?

List every system the business relies on, ask what happens if each is unavailable for an hour, a day and a week, and rank them. That ranking becomes the order of recovery.

| System | Impact if down for a day | RTO | RPO | Priority |
|---|---|---|---|---|
| Business email | Cannot reach customers or suppliers | 4 hours | 1 hour | 1 |
| Online store or booking system | Lost sales and bookings | 4 hours | 15 minutes | 1 |
| Client portal or web app | Clients cannot see updates or approve work | 8 hours | 1 hour | 2 |
| Accounting software | Invoices and payments delayed | 1 day | 1 day | 2 |
| Marketing website | Fewer new enquiries | 1 day | 1 week | 3 |
| Shared drive | Staff slowed down | 1 day | 1 day | 3 |

Your numbers will differ. The value is in having the conversation and writing the answers down.

## What should a disaster recovery plan include?

A useful plan covers scope, contacts, roles, the system priority list with RTO and RPO, recovery steps for each critical system, where backups are and how to restore them, communication templates and the testing schedule.

A one-page template you can copy:

1. **Purpose and scope:** which systems and locations the plan covers.
2. **Who declares a disaster:** the named person, and their backup, who decides to activate the plan.
3. **Contact list:** staff, developer, hosting provider, internet provider, insurer, bank, with phone numbers. Keep a printed copy.
4. **Roles:** who restores systems, who talks to customers, who talks to suppliers and insurers.
5. **System priority list:** the table above, with RTO and RPO for each.
6. **Recovery steps:** for each priority one system, the steps to restore it, or a link to the runbook.
7. **Backup locations:** where each backup is, how to reach it and who has access.
8. **Communication templates:** short messages for customers, staff and suppliers, ready to adapt.
9. **After-incident review:** a reminder to record what happened and update the plan.
10. **Test schedule and version date.**

Detailed step-by-step instructions belong in an operations runbook, which I describe in my guide to [software documentation](/blog/software-documentation/).

## How do backups fit into disaster recovery?

Backups are the raw material of recovery. Your RPO decides how often they must run, and your RTO decides how quickly they must restore. A plan that assumes a backup works without testing it is a plan built on hope.

Make sure that backups:

- Run at least as often as each system's RPO.
- Are stored separately from the system they protect, with at least one copy that ransomware cannot alter.
- Have been restored in a test, with the time recorded, so you know your real RTO.

My guide to [data backup for small business](/blog/data-backup-small-business/) covers the 3-2-1 rule and restore testing in detail.

## What about websites and web apps?

For websites and custom web applications, recovery usually means restoring the code, the database and stored files to working hosting, then pointing the domain at it. Ask your developer to document and test exactly how long that takes.

Questions to put to your developer or host:

1. If our hosting account disappeared today, how would we rebuild the site elsewhere, and how long would it take?
2. Is the code stored in a repository the business owns?
3. How far back can the database be restored, and to what point in time?
4. Who has access to the domain's DNS settings to redirect traffic?
5. Is there monitoring that alerts us when the site goes down?

These answers also tell you what your uptime promises are really worth; see my guide to [uptime and SLAs explained](/blog/uptime-sla-explained/).

## How do you test a disaster recovery plan?

Run a tabletop exercise once a year: gather the team, describe a realistic scenario, and walk through the plan step by step, noting every gap. Pair it with real restore tests of backups through the year.

Example tabletop scenario: "It is Monday 8am. The shared drive is encrypted and staff cannot open files. The website is still up." Then ask: who is called first? Where is the contact list? Which backup do we restore? How do we tell customers about delays? Each hesitation is an item to fix.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and I encourage every client to run at least one restore test before they need it for real.

## Key takeaways

- A disaster recovery plan answers the hard questions before the disaster.
- Set RTO (how long you can be down) and RPO (how much data you can lose) for each system.
- Rank systems and restore in that order.
- Keep the plan short, printed and paired with tested backups and a runbook.
- Test yearly with a tabletop exercise and update after every change or incident.

If you want help writing a recovery plan for your website, app and data, or testing whether your backups would hold up, [book a free call](/#book).
