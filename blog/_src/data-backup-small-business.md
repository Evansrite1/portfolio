title: Data Backup for Small Business: The 3-2-1 Plan
description: A practical data backup plan for small business: what to back up, the 3-2-1 rule, how often to run backups, cloud vs local storage, and how to test a restore.
date: 2026-12-10
category: Guides
keywords: data backup small business, backup plan, 3-2-1 backup rule, cloud backup for business, website backup, database backup, restore test, website maintenance cost for small business, custom web application
faq: What is the 3-2-1 backup rule? || Keep at least three copies of important data, on two different types of storage, with one copy off-site. Many businesses now add that one copy should be offline or immutable so ransomware cannot change it.
faq: How often should a small business back up data? || As often as you could bear to lose. If losing a day of orders would hurt, back up at least daily. Busy databases may need continuous or hourly backups, while rarely changing files may only need weekly copies.
faq: Is Google Drive or OneDrive a backup? || Sync services are not full backups on their own, because deletions and encrypted files sync too. Their version history helps, but keep a separate backup that is not automatically changed when your files change.
faq: How do I know my backups work? || Restore from them. Pick a file, a mailbox or a full website and restore it to a test location on a regular schedule, at least quarterly, and time how long it takes.
---
A small business data backup plan means keeping regular, separate copies of everything you cannot afford to lose, such as customer records, accounts, website files, databases and email, and proving those copies can be restored. The proving part is what most businesses skip, and it is the part that decides whether a bad day becomes a disaster.

This guide gives you a plan you can set up in an afternoon and then check in minutes each month.

## Why does a small business need a backup plan?

Because data gets lost in ordinary ways all the time: a laptop is stolen, a staff member deletes the wrong folder, a website update breaks the database, or ransomware encrypts the office. A backup turns each of those into an inconvenience instead of a crisis.

The question is never whether you will need a backup, only when and how quickly you will need it back.

## What data should a small business back up?

Back up anything that would cost money, customers or legal trouble to recreate: customer and sales records, accounting data, contracts, email, website files and databases, design files, and the settings of key systems.

Make a short inventory:

| Data | Where it lives | How often it changes | Backup frequency |
|---|---|---|---|
| Accounting records | Cloud accounting software | Daily | Provider backups plus monthly export |
| Customer database | CRM or custom app | Constantly | Daily or more, automatic |
| Website files | Hosting | On updates | Weekly and before every change |
| Website or app database | Hosting or cloud database | Constantly for stores and portals | Daily or continuous |
| Email | Email provider | Constantly | Separate backup service |
| Shared documents | Drive or file server | Daily | Daily, with version history |
| Staff laptops | Each device | Daily | Daily to cloud backup |

Do not forget the "invisible" data: domain and DNS settings, app configurations, and the list of integrations and their keys. Rebuilding those from memory is slow.

## What is the 3-2-1 backup rule?

Keep three copies of your data, on two different kinds of storage, with one copy off-site. It protects against a single failure, a single location problem and a single provider problem at the same time.

For a small business, that might look like:

1. **Copy one:** the live data (your laptop, server, website or cloud app).
2. **Copy two:** a local backup, such as an external drive or network storage in the office.
3. **Copy three:** an off-site cloud backup with a different provider or account.

Ransomware has added a modern twist: at least one copy should be offline or immutable, meaning it cannot be changed or deleted for a set period, even with an admin password. My guide to [ransomware for small business](/blog/ransomware-small-business/) explains why attackers hunt for backups first.

## Cloud backup or local backup: which is better?

Use both. Local backups restore quickly; cloud backups survive fire, theft and office-wide problems. Relying on either alone leaves an obvious gap.

| | Local backup | Cloud backup |
|---|---|---|
| Restore speed | Fast for large amounts of data | Slower for large restores, depends on internet |
| Protection from fire or theft | No, unless taken off-site | Yes |
| Protection from ransomware | Only if disconnected | Better with versioning or immutability |
| Running cost | Hardware up front | Ongoing subscription |
| Effort | Someone must swap or check drives | Mostly automatic |

## How should website and app databases be backed up?

Websites and web apps need automatic database and file backups stored outside the hosting account, kept for several weeks, and taken before every update. Hosting snapshots are helpful, but if the hosting account is lost, those go with it.

Questions to put to your developer or host:

- How often is the database backed up, and how far back can we restore?
- Are backups stored with a different provider or account from the live site?
- Who can delete backups, and is that protected with 2FA?
- Can we restore a single record or only the whole database?
- How long would a full restore take?

For a custom web application holding client data, I plan backups at the same time as the database design, because the right approach depends on how much data changes and how much you could afford to lose. Backups are also part of what ongoing website maintenance cost for small business sites should include, so check your care plan says who checks them.

## How do you test a backup restore?

Choose something to restore, restore it to a safe test location rather than over the live data, check it opens and is complete, and record how long it took. Do this at least every quarter, rotating between files, email and the website or database.

A simple restore drill:

1. Pick the item: one folder, one mailbox, or the full website.
2. Restore it to a test folder, a spare computer or a staging copy of the site.
3. Open it and check that recent data is present.
4. Write down the date, what was restored, how old the data was and how long it took.
5. Fix anything that went wrong and update the plan.

Those timings become the numbers in your [disaster recovery plan](/blog/disaster-recovery-plan/), where you decide how long the business can be down and how much data it can lose.

## Common backup mistakes

- **Treating sync as backup.** A deleted or encrypted file syncs everywhere.
- **Backups in the same place as the original.** Same server, same account, same office.
- **No one checks the reports.** Failed backups can fail silently for months.
- **Keeping only one version.** If a problem is noticed late, you need copies from before it started.
- **Never restoring.** Untested backups give confidence without proof.

## Key takeaways

- Back up anything costly to recreate, including website databases and system settings.
- Follow the 3-2-1 rule and keep one copy offline or immutable.
- Combine local backups for speed with cloud backups for safety.
- Store website and app backups outside the hosting account.
- Test restores every quarter and time them.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. If you want help checking that your website or app backups would really get you back online, [book a free call](/#book).
