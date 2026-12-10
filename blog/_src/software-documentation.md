title: Software Documentation: What to Ask Your Developer For
description: What software documentation a business should get from its developer: the key documents, what each contains, where to keep them and how to keep them current.
date: 2026-12-10
category: Hiring a developer
keywords: software documentation, software documentation for business, technical documentation, project handover, runbook, readme, how to hire a developer, hire full stack developer, custom web application, web app development, api developer, api developer portal
faq: What documentation should I get from my software developer? || At minimum: an overview of how the system works, setup and deployment instructions, a list of accounts and services with who owns them, how backups and restores work, an API and integration list, and a simple user guide for staff and admins.
faq: Why is software documentation important for a small business? || It stops you depending on one person. With good documentation, a new developer can understand, fix and extend your system quickly, and your team can use it properly without constant questions.
faq: Who should own software documentation? || The business should own it and store it in its own accounts, just like the code. The developer writes and updates it as part of the work, and it should be handed over at every major milestone.
faq: Does documentation slow down development? || Writing it takes some time, but it saves far more later when fixing problems, onboarding new developers or changing suppliers. Keeping documents short and updated with each change keeps the cost low.
---
Software documentation is the set of written guides that explain how your system works, how to run it, how to fix it and how to use it, so the business does not depend on one developer's memory. For a small business, the essentials are a system overview, setup and deployment steps, a list of accounts and integrations, a backup and recovery guide, and a short user guide.

Many owners only discover their documentation is missing when a developer leaves or something breaks at a bad moment. This guide tells you what to ask for before that happens.

## Why does software documentation matter to a business owner?

Because without it, your software is effectively owned by whoever understands it. Documentation lets you change developers, bring in help, recover from problems and train staff without being held hostage by missing knowledge.

Three situations where it pays for itself:

- **A developer leaves** and the next one needs weeks to understand the system instead of days.
- **Something breaks at night** and the person on call needs to know how to restart, roll back or restore.
- **A new staff member joins** and needs to use the admin area correctly without shadowing someone for a week.

## What documents should a developer hand over?

Ask for seven documents, each short and practical: system overview, setup guide, deployment guide, accounts and services register, integrations and API list, operations runbook, and user and admin guides.

| Document | What it answers | Main reader |
|---|---|---|
| System overview | What are the parts, and how do they fit together? | Any developer, the owner |
| Setup guide (README) | How do I run this on a new computer? | Developers |
| Deployment guide | How do changes go live, and how do we undo a bad release? | Developers |
| Accounts and services register | Which accounts exist, who owns them, when do they renew? | Owner |
| Integrations and API list | What connects to what, using which keys, stored where? | Developers, owner |
| Operations runbook | What do we do when X breaks? How do we restore backups? | Whoever is on call |
| User and admin guides | How do staff do their daily tasks? | Staff, admins |

## What should a system overview include?

A one-to-three page plain-language description of the system: its main parts, the technologies used, where it is hosted, where data is stored, and a simple diagram of how information flows. A new developer should understand the shape of the system in fifteen minutes.

For example, an overview might say: the website front end is React, the back end is FastAPI, the database is PostgreSQL on a managed host, files are stored in cloud storage, payments go through a provider's API, and emails are sent through a mail service. That one paragraph saves hours of digging.

## What is an operations runbook?

A runbook is a step-by-step guide for routine and emergency tasks: restarting a service, restoring a backup, rotating a leaked key, renewing a certificate, or rolling back a bad release. It is written so someone under pressure can follow it without guessing.

A good runbook entry follows this pattern:

1. **What it is for:** "Restore the database to an earlier point."
2. **When to use it:** "After data was deleted or corrupted."
3. **Who may do it:** named roles.
4. **Steps:** numbered, with exact places to click or commands to run.
5. **How to check it worked:** what you should see afterwards.
6. **Who to tell:** internal contacts and, if needed, customers.

Runbooks connect directly to your [disaster recovery plan](/blog/disaster-recovery-plan/), which decides how fast you need to recover; the runbook says how.

## What should the accounts and services register contain?

Every account the system depends on: domain registrar, hosting, database, email service, payment provider, analytics, app stores, code repository and paid APIs. For each, record the owner, who has access, the renewal date and where the login is stored.

Never put passwords in the register itself. Store them in the business's password manager and note only where they are. The register's main job is to prove the business owns its own accounts, which is one of the first things I check when taking over a project.

## Where should documentation be kept?

Keep it in a place the business owns and controls, ideally alongside the code in the business's own repository, with user guides in a shared drive or help centre. It should not live only on a developer's laptop or personal account.

Simple rules:

- Technical documents live in the code repository, so they change with the code.
- User guides live where staff already look, such as a shared drive or a help page in the admin area.
- Diagrams are saved as editable files, not only as screenshots.
- Everything has a "last updated" date.

## How do you keep documentation up to date?

Make updating documentation part of finishing any change, not a separate project. A feature is not done until the relevant guide reflects it. Review all documents briefly every six months.

Questions to put in your contract or brief when you hire a developer:

- Will documentation be delivered with each milestone, not only at the end?
- Which documents will you provide, and in what format?
- Will the setup guide let another developer run the project from scratch?
- Will you update the runbook when you change hosting, backups or integrations?

If you are deciding how to hire, my guide on how to [hire a full stack developer](/blog/hire-full-stack-developer/) covers what else to agree before work starts.

## A practical example

On client projects such as [CareTRAC](/work/caretrac/), a portal with a FastAPI back end and React front end, the documentation that matters most day to day is not long technical prose. It is a clear map of the parts, how releases go live, where backups are and how to restore them, and short guides for the people who manage users and projects.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and I treat handover documents as part of the product, because the business should never need me to understand its own system.

## Key takeaways

- Documentation protects you from depending on one person's memory.
- Ask for seven essentials: overview, setup, deployment, accounts register, integrations list, runbook, user guides.
- Keep it in accounts the business owns, alongside the code.
- Never store passwords in documents; point to the password manager instead.
- Update documents as part of every change, and review twice a year.

If you have a system with little or no documentation and want it understood and written down, [book a free call](/#book).
