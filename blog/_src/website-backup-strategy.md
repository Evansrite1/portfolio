title: Website Backup Strategy: How to Never Lose Your Site
description: A practical website backup strategy for small businesses: what to back up, how often, where to store copies, the 3-2-1 rule and testing your restores.
date: 2026-12-10
category: Guides
keywords: website backup strategy, how to back up a website, how often should i back up my website, 3-2-1 backup rule, wordpress backup, website backup service, restore website from backup, database backup, website maintenance cost for small business, website for small business owners, online store for small business, client portal for small business
faq: How often should I back up my website? || Match it to how often your data changes. A brochure site that changes monthly can be backed up weekly, while an online store, booking system or client portal needs at least daily backups, and sometimes more often.
faq: Is my hosting company's backup enough? || It is a helpful first layer, but not enough on its own. Host backups may be kept for a short time, stored on the same infrastructure, or lost if your account is suspended. Keep at least one copy somewhere you control.
faq: What is the 3-2-1 backup rule? || Keep three copies of your data, on two different kinds of storage, with one copy kept off-site. For websites, that usually means the live site, a host backup, and an automatic copy in separate cloud storage.
faq: How do I know my backup works? || Restore it. Every few months, restore a backup to a staging site or test environment and check that pages, images, forms and data are all there. A backup you have never restored is not proven.
---
A good website backup strategy means automatic backups of both files and database, at a frequency that matches how often your data changes, stored in at least one place separate from your host, and tested by actually restoring them. Most businesses discover their backups were incomplete only when they need them. This guide helps you find out now instead.

## Why do websites need backups if the host already has them?

Because host backups can be short-lived, stored on the same systems as your site, missing your database, or unavailable if your account is suspended or the host has a major failure. Your own off-site copy is insurance against all of those.

Real reasons people need backups:

- A plugin or code update breaks the site
- A hack that needs a clean restore point
- Someone deletes a page, product or customer record by mistake
- A billing problem gets the hosting account suspended
- Moving to a new host or developer

## What exactly should be backed up?

Everything needed to rebuild the site exactly as it was, not just the files you can see.

| Part | What it contains | Often forgotten? |
|---|---|---|
| Website files | Code, theme, plugins, configuration | Sometimes the config file |
| Database | Pages, posts, products, orders, users, settings | Yes, the most common gap |
| Uploads and media | Images, PDFs, videos | Sometimes, because of size |
| Email | Mailboxes, if hosted on the same server | Very often |
| DNS records | Where the domain points, email records | Almost always |
| Third-party data | Form submissions, CRM, payment records | Often assumed safe |
| Code repository | Source code for custom sites | Should be in Git |

## How often should I back up my website?

As often as you can afford to lose data. Ask: "If the site broke right now, how much work or how many orders could I bear to re-enter?"

- **Brochure site, changes monthly:** weekly backups, plus one before every change
- **Blog updated a few times a week:** daily backups
- **Online store or bookings:** daily at minimum; busy stores may need more frequent database backups
- **Client portal or app with constant changes:** frequent automated database backups or continuous backups if your database provider offers them

Keep history, not just the latest copy. Some problems, especially hacks, are noticed weeks later, so you need restore points from before they started. A common pattern is daily copies for a few weeks plus monthly copies for several months.

## What is the 3-2-1 backup rule for websites?

Keep three copies of your data, on two different types of storage, with one copy off-site. It is an old IT rule that still works.

For a typical small business site:

1. **Copy one:** the live site itself.
2. **Copy two:** your host's automatic backups.
3. **Copy three:** an automatic backup sent to separate cloud storage you control, such as an Amazon S3, Backblaze B2, Google Drive or Dropbox account in the business's name.

## How do I set up website backups step by step?

1. **List every part** from the table above that applies to your site.
2. **Check what your host backs up,** how often and for how long, and whether the database is included.
3. **Choose an off-site backup method.** On WordPress, a reputable backup plugin or a host feature that sends copies to external storage. On custom sites, scheduled database dumps and file copies, with code in a Git repository.
4. **Create the storage account in the business's name,** not a freelancer's.
5. **Set the schedule** based on how often data changes.
6. **Set retention:** how many daily, weekly and monthly copies to keep.
7. **Turn on failure alerts** so you know if a backup does not run.
8. **Export DNS records** and save them with your backups.
9. **Test a restore** to a staging site and write down the steps.
10. **Repeat the test** every few months, and after any major change.

## How should backups work on different platforms?

The approach changes depending on what you are running.

- **WordPress and WooCommerce:** backup plugin or host tool, files plus database, sent off-site. Back up before every update. See [WordPress security](/blog/wordpress-security/) for related habits.
- **Website builders (Wix, Squarespace, Shopify, Webflow):** the platform backs up its own systems, but you cannot always download a full copy. Export what you can (products, orders, contacts, blog posts) regularly, and keep your own copies of images and text.
- **Custom sites and apps:** code in a Git repository, automatic database backups from your database provider, files in storage with versioning, and an off-site export.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. On the systems I build, such as [Sky Team Ife](/work/sky-team-ife/), a live operations dashboard on Supabase, the data matters far more than the code, because the code can be redeployed but weekly reports and attendance records cannot be recreated.

## What mistakes make backups useless?

- **Backing up files but not the database**
- **Storing backups on the same server** as the site
- **Keeping only one copy,** which gets overwritten by a broken or hacked version
- **Never testing a restore**
- **Backups stored in a former developer's account**
- **No alert when backups fail,** so they silently stopped months ago

## What does a restore look like in an emergency?

Calm and quick, if you practised. Pick the most recent clean backup, restore it to staging first if time allows, check it, then restore to live. After a hack, also fix the original weakness before going live again, as described in [hacked website recovery](/blog/hacked-website-recovery/).

## How much do backups cost?

Usually very little compared with the cost of losing data. Many hosts include basic backups, reputable backup plugins have free or low-cost tiers, and cloud storage for a small site is inexpensive. Check current pricing for the services you choose.

The real cost is setup time and the occasional restore test. An hour or two to set up properly and half an hour every few months to test is a small price for being able to recover from almost anything.

## Key takeaways

- Back up files, database, media and DNS records, not just what you can see.
- Match backup frequency to how often your data changes.
- Follow 3-2-1: three copies, two storage types, one off-site.
- Keep history so you can restore from before a problem started.
- Test restores every few months, or you do not really have a backup.

If you are not sure your backups would actually save you, [book a free call](/#book) and we can check your setup.
