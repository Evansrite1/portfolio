title: Data Migration Guide: Move Systems Without Losing Data
description: A practical data migration guide: how to plan, map, clean, test and cut over to a new system, with a checklist, a rollback plan and the mistakes to avoid.
date: 2026-12-10
category: Apps and systems
keywords: data migration guide, data migration plan, data migration checklist, migrate to new system, crm migration, database migration, website migration, custom crm development, custom web application, api integration, business process automation
faq: What is data migration? || Data migration is moving data from one system to another, for example from spreadsheets to a database, from one CRM to another, or from an old app to a new one, while keeping it complete, accurate and usable.
faq: How long does a data migration take? || It depends on the amount of data, how messy it is and how different the two systems are. A small spreadsheet import can take days, while moving years of records from an old custom system can take weeks, mostly spent on mapping, cleaning and testing.
faq: What is the biggest risk in data migration? || Silent data loss or corruption: records that do not arrive, fields that land in the wrong place, or relationships between records that break. Careful mapping, test runs and reconciliation counts are the defence.
faq: Should we run the old and new systems in parallel? || For critical systems, a short parallel period helps catch problems, but it doubles the work for staff. Many small businesses do a test migration, then a single planned cutover with a rollback plan instead.
---
Data migration is the process of moving your business data from an old system to a new one, such as spreadsheets to a database or one CRM to another, so that everything arrives complete, correct and usable on day one. Done well, staff barely notice. Done badly, you discover missing customers and broken records weeks later, when the old system is gone.

The secret is that most of the work happens before any data moves. This guide walks through a plan you can follow with your developer.

## Why do data migrations go wrong?

Most failures come from poor mapping, dirty source data, no test run and no way back. The technical copy is usually the easy part; understanding what the old data really means is the hard part.

Typical problems:

- A "status" column in the old system uses five values, the new one expects three.
- Dates stored as text in different formats.
- The same customer entered three times with slightly different names.
- Attachments and files left behind because nobody listed them.
- Links between records (this invoice belongs to that customer) breaking in transit.

## What are the steps in a data migration plan?

A reliable migration follows seven steps: inventory, mapping, cleaning, building the import, test migration, cutover and verification. Skipping the test migration is the most common and most expensive shortcut.

1. **Inventory.** List every source of data: tables, spreadsheets, files, attachments, and how many records each holds.
2. **Map.** For each old field, decide where it goes in the new system, how it changes, or whether it is dropped.
3. **Clean.** Remove duplicates, fix formats, fill required fields, and decide what old data is worth keeping.
4. **Build the import.** Scripts or import tools that transform and load the data, written so they can be rerun.
5. **Test migration.** Run the full import into a copy of the new system and have real users check it.
6. **Cutover.** Freeze changes in the old system, run the final import, switch everyone over.
7. **Verify and support.** Reconcile counts and totals, fix stragglers, and keep the old data accessible read-only for a while.

## How do you map data between two systems?

Build a mapping sheet with one row per field: old name, new name, type, rules for converting values, and who confirmed it. This document becomes the contract for the migration and the place to settle disagreements.

| Old field | New field | Rule | Example |
|---|---|---|---|
| Cust Name | first_name, last_name | Split on the last space; flag single names | "Ada Okafor" becomes Ada / Okafor |
| Phone | phone | Convert to international format | 0803... becomes +234803... |
| Status | stage | Map 5 old values to 3 new ones | "Hot" and "Warm" become Active |
| Created | created_at | Parse three date formats; flag failures | "03/04/22" needs a day/month rule |
| Notes | notes | Copy as is | |
| Fax | (dropped) | Confirmed unused | |

The date row matters more than it looks. A value like 03/04/22 means March in some countries and April in others, and getting it wrong silently corrupts every record.

## How should you clean data before migrating?

Clean in the old system or in a staging copy before importing, not after. Remove duplicates, standardise formats, archive records you no longer need, and agree on a rule for every messy case so the import does not have to guess.

Decide upfront how far back to migrate. Moving ten years of inactive records into a new CRM can make it slower and noisier. Archiving old data in a read-only export is often the cleaner choice, provided you keep anything you are legally required to retain.

## How do you test a data migration?

Run the full migration into a test copy of the new system, then check it three ways: counts, spot checks and real use. Fix the scripts and rerun until all three pass.

- **Counts:** the number of customers, orders, invoices and files should match, or the difference should be explained.
- **Totals:** sums such as total invoice value per year should match between systems.
- **Spot checks:** pick 20 records, including messy ones, and compare them field by field.
- **Real use:** ask staff to do their normal tasks in the test system for a day. They spot problems that counts miss.

## What should a cutover and rollback plan include?

The cutover plan sets the freeze time, the order of steps, who does each and how long it should take. The rollback plan states the point at which you would abandon the switch and return to the old system, and exactly how.

A cutover checklist:

1. Announce the date and the freeze window to staff and, if needed, customers.
2. Take a full backup of the old system.
3. Freeze changes in the old system.
4. Run the final migration scripts.
5. Reconcile counts and totals.
6. Switch integrations, logins and links to the new system.
7. Confirm key workflows work end to end.
8. Keep the old system read-only for an agreed period.

The backup in step two is your safety net. My guide to [data backup for small business](/blog/data-backup-small-business/) covers how to make sure that backup can actually be restored.

## What about integrations and automations?

Every integration pointing at the old system must be moved or rebuilt: payment providers, forms, booking tools, email platforms and any business process automation. List them during the inventory, because a forgotten webhook means data keeps flowing into a system nobody watches.

For each API integration, record what it sends, where it points now, what must change, and how you will confirm it works after cutover.

## A real-world pattern: from messages and spreadsheets to one system

Many migrations I see are not system to system but chaos to system. Before [CareTRAC](/work/caretrac/), project updates for Care General Construction lived in text threads and phone calls. Moving to a client portal meant deciding which information mattered and giving it a proper home, not copying every message.

If your current "system" is a set of spreadsheets, start with my guide on how to [replace spreadsheets with a database](/blog/replace-spreadsheets-with-a-database/), which covers designing the destination before you move anything.

## Key takeaways

- Most migration work is inventory, mapping and cleaning, not copying.
- A written mapping sheet prevents silent errors such as mixed date formats.
- Always run a full test migration and check counts, totals, samples and real use.
- Have a cutover plan, a fresh backup and a clear rollback point.
- Move or rebuild every integration that points at the old system.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. If you are planning a move to a new CRM, database or custom web application, [book a free call](/#book) and we can map it out.
