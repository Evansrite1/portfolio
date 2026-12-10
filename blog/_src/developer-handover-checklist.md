title: Developer Handover Checklist: What You Should Receive
description: A developer handover checklist for business owners: every account, file, password and document you should receive when a project ends or a developer leaves.
date: 2026-12-10
category: Hiring a developer
keywords: developer handover checklist, software handover checklist, website handover checklist, what to get from your web developer, project handover document, get source code from developer, developer leaving handover, website handover from developer, app handover checklist, hire a developer, hire a web developer, hire freelance developers, website maintenance, change web developer, switch developers
faq: What should a developer hand over at the end of a project? || All account access in your name, the complete source code in your repository, environment settings, a list of services and subscriptions, documentation on how to run and edit the system, and any design files and licences.
faq: How do I get my website files from my developer? || Ask in writing for the full source code, database export and all logins. If the code is in a repository such as GitHub, ask for it to be transferred to your account or organisation.
faq: What documentation should a developer provide? || At minimum, how to log in and edit content, how the system is set up and deployed, what third-party services it uses, where backups are and how to restore them, and any known issues.
faq: When should handover happen? || Plan it from the start and do it at every major milestone, not just at the end. That way, if anything changes suddenly, you already have most of what you need.
---
A complete developer handover gives you every account in your name, the full source code in your own repository, the settings needed to run it, a list of every service it depends on, and plain documentation on how to edit, deploy and restore it. If any of those are missing, the next developer starts by guessing, and guessing is expensive. Use the checklist below whether a project is finishing or a developer is leaving.

## Why does a proper handover matter?

A proper handover means you can keep your product running, hire someone new, or fix an emergency without the original developer. Without one, you are dependent on a single person's memory and goodwill.

Handover is not a sign of distrust. Good developers expect it, and many prefer it, because it means they are not on call forever for a project they finished.

## When should handover happen?

Handover should be planned at the start and partly done at every milestone, then completed at launch or when the developer leaves. Leaving it to the final day is how things get forgotten.

A simple rhythm:

1. **Day one:** accounts created in your name, developer invited.
2. **Each milestone:** code pushed to your repository, short notes updated.
3. **Launch:** full checklist below completed and walked through on a call.
4. **Thirty days later:** quick review of anything that came up since launch.

## What accounts and access should you receive?

You should hold owner or admin access to every account the product depends on. Ideally these were created in your name from the start; if not, ask for them to be transferred.

| Account | What to check | Done? |
|---|---|---|
| Domain registrar | You are the owner, renewal on your card | |
| DNS provider (if separate) | You can log in and see records | |
| Hosting or cloud (Vercel, AWS, a host) | Owner access, billing in your name | |
| Database (Supabase, Postgres, etc.) | Admin access, backups visible | |
| Code repository (GitHub or similar) | Repo is in your organisation | |
| Email sending service | Owner access, sending domain verified | |
| Payment provider (Stripe, Paystack, etc.) | Owner account in your business name | |
| Analytics and Search Console | You are an owner, not just a viewer | |
| App store accounts | In your business name | |
| Third-party APIs and keys | Accounts in your name, keys can be rotated | |
| Website admin or CMS | Admin login for you | |

## What code and technical files should you receive?

You should receive the complete source code in your repository, plus everything needed to run it on a fresh machine. Code alone is not enough if no one knows how to start it.

- Full source code, with history, in your repository
- A list of environment variables (settings and secret keys) with what each one does, shared securely, not in plain email
- Database structure and a recent export
- Any scripts used to deploy or run scheduled jobs
- Design files (Figma or similar) and brand assets
- Licences for paid plugins, themes, fonts and tools

## What documentation should a developer provide?

Documentation should let a new developer get the project running and let you do everyday tasks without help. It does not need to be long; a few clear pages beat a huge unread manual.

A good handover document covers:

- **What the system does** and who uses it
- **How it is built:** main technologies and where each part runs
- **How to run it locally** and how to deploy changes
- **Third-party services:** what each is for and what it costs
- **Backups:** where they are, how often, how to restore
- **Admin tasks:** adding users, editing content, refunds, exports
- **Known issues and ideas for later**

## How do you handle passwords and secrets safely?

Share passwords and secret keys through a password manager or a secure sharing tool, never in plain chat or email. After handover, change the important passwords and rotate API keys so only current people have access.

Practical steps:

- Use a password manager you control, with a shared vault for the project.
- Turn on two-factor authentication for the domain, hosting, repository and payment accounts.
- Remove or reduce the developer's access once support ends.
- Keep a list of who has access to what.

## How do you check the handover actually works?

Test it: ask a second person, ideally another developer, to follow the documentation and get the project running. If they cannot, the handover is not finished.

You can also do a simple owner test yourself:

- Log in to each account on the checklist.
- Make a small content change and see it appear.
- Find the latest backup.
- Find where the monthly costs are billed.

For a deeper look at what a new developer does with a handover, see [how to take over an existing codebase](/blog/take-over-an-existing-codebase/).

## What if a developer has already left without a handover?

Start by listing everything you can still access, then contact each provider to recover accounts that are in your business's name. Domain registrars and hosting providers usually have recovery processes when you can prove ownership.

Then ask the previous developer, politely and in writing, for the missing items on this checklist. Many are happy to help when asked clearly. If the project is in trouble overall, read [how to rescue a failed software project](/blog/rescue-a-failed-software-project/).

## What should a handover call cover?

A handover call should walk through the live product, every account on the checklist, how changes are deployed, how backups are restored and what is still unfinished. Record it if both sides agree, so you can watch it again later.

A simple agenda:

1. Quick tour of the product from a user's point of view
2. Log in together to each account and confirm your access level
3. Where the code is and how a change goes live
4. Backups: where they are and how to restore one
5. Running costs and renewal dates
6. Known issues, open tasks and ideas for later
7. Who to contact for support from now on

Keep notes in the shared handover document, and agree a date by which any missing items will be sent.

## Key takeaways

- Plan handover from day one and update it at every milestone.
- Every account should be in your name with owner access.
- You need code, settings, database, design files and licences, not code alone.
- Short, practical documentation beats a long manual.
- Test the handover with a second person, then rotate passwords and keys.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. If you need help checking a handover you have received, or taking over a project someone else built, [book a free call](/#book).
