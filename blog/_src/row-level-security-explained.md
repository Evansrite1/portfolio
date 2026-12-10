title: Row-Level Security Explained for Business Owners
description: Row-level security explained in plain words: what it is, how it keeps users to their own records, how Supabase uses it, and when your app really needs it.
date: 2026-12-10
category: Apps and systems
keywords: row-level security, row level security explained, supabase row level security, postgres row level security, multi tenant app, user permissions, custom dashboard for business, admin dashboard development, client portal, customer portal development, custom web application, saas development
faq: What is row-level security? || Row-level security (RLS) is a database feature that decides, for every row of data, which users may read or change it. The database itself filters the data, so a user only ever receives the records they are allowed to see.
faq: Why use row-level security instead of checking permissions in the app? || App-level checks work, but one missed check in one screen can expose data. RLS adds a second layer in the database, so even a bug in the app or a direct database request cannot return another user's rows.
faq: Does Supabase use row-level security? || Yes. Supabase is built on PostgreSQL and relies on its row-level security. Tables exposed to the browser should have RLS turned on with policies, otherwise anyone with the public key may be able to read them.
faq: Does row-level security slow down an app? || Usually not noticeably when policies are simple and the columns they check are indexed. Complex policies on very large tables need care, which a developer can test before launch.
---
Row-level security (RLS) is a database feature that controls which rows of data each user can read or change, so the database itself refuses to hand over records that belong to someone else. If your app has customers, locations, teams or clients who must never see each other's data, row-level security is one of the strongest ways to guarantee that.

I use it in real projects, including the live Sky Team Ife operations dashboard, so this explanation comes from building with it, not just reading about it.

## What is row-level security, in plain words?

Think of a database table as a spreadsheet where each row is one record: one booking, one report, one invoice. Row-level security attaches a rule to the table saying which rows a given person may see, and the database applies that rule to every request automatically.

Without RLS, the database hands over whatever the app asks for, and the app is trusted to filter it correctly. With RLS, even if the app asks for "all invoices", a customer only ever receives their own.

## Why does row-level security matter for business apps?

Because broken access control, where users can reach data that is not theirs, is one of the most common serious flaws in web applications. RLS puts a guard at the lowest level, so a single coding slip in one screen does not become a data leak.

Here is the kind of bug it prevents. A customer opens their invoice at an address ending in /invoice/1042. They change the number to 1043 and see another customer's invoice. With row-level security in place, the database returns nothing for 1043, because that row is not theirs.

## How does row-level security work?

You switch RLS on for a table, then write policies: short rules like "a user can read a row if the row's owner matches the logged-in user". The database checks each row against the policies on every read, insert, update and delete.

A simplified example in PostgreSQL looks like this:

```sql
alter table reports enable row level security;

create policy "Members read their own location's reports"
on reports for select
using (location_id in (
  select location_id from memberships where user_id = auth.uid()
));
```

In plain words: turn on RLS for the reports table, then allow a person to read a report only if it belongs to a location they are a member of. Anything else is invisible to them. Separate policies control who can add, edit or delete.

## A real example: Sky Team Ife

[Sky Team Ife](/work/sky-team-ife/) is a live operations dashboard I built for a multi-location organization, covering attendance, weekly reports and rankings. It runs on Supabase and Vercel, and row-level security in the database decides what each signed-in person can reach.

The value of doing it in the database is consistency. Every screen, export and future feature goes through the same rules, so nobody has to remember to add a permission check each time a new page is built. That matters even more for a custom dashboard for business use that will keep growing after launch.

## Row-level security vs app-level permissions

Both are useful, and the safest systems use both. App-level checks shape what the interface shows; RLS guarantees what the database will release. Relying on the interface alone is the weak option.

| Approach | Where the rule lives | Strength | Weakness |
|---|---|---|---|
| Hiding buttons in the interface | Browser | Clean user experience | No real protection on its own |
| Server-side checks in the app | Backend code | Flexible, good for complex logic | Every endpoint must remember to check |
| Row-level security | Database | Applies to every query, every time | Needs careful design and testing |
| Separate database per client | Infrastructure | Very strong isolation | Expensive and harder to maintain |

## When does an app need row-level security?

When different users, teams or customers share the same tables but must only see their own part. Client portals, multi-location dashboards, SaaS products and any app where the browser talks directly to the database are strong candidates.

Typical cases:

- **Client portal or customer portal development:** each client sees only their projects, files and invoices.
- **Multi-location businesses:** a branch manager sees their branch; head office sees all.
- **SaaS development:** each company account (a "tenant") is kept separate inside shared tables.
- **Admin dashboard development:** staff roles see different slices, while admins see everything.
- **Supabase or Firebase-style apps:** where the browser queries the database directly, RLS is not optional, it is the main line of defence.

## How do you plan row-level security for a new app?

Start by writing down, in normal sentences, who should see and change what. Turn those sentences into roles and relationships in the data, then into policies, then test them by trying to break them.

A planning process I follow:

1. **List the roles:** for example owner, manager, staff, client.
2. **Write the rules in plain English:** "A manager can read and edit reports for their own location."
3. **Make sure the data supports the rules:** every report row needs a location, every user needs a membership.
4. **Write policies for each action:** reading, adding, editing and deleting are separate decisions.
5. **Default to deny:** if no policy allows it, nobody gets it.
6. **Test as each role:** log in as a staff member and try to read another location's data. It should fail.
7. **Index the columns policies use,** so checks stay fast as data grows.
8. **Keep powerful server keys on the server:** service keys that bypass RLS must never reach the browser.

## Common row-level security mistakes

- **Forgetting to enable RLS on a new table.** One unprotected table undoes the rest.
- **A policy that is too broad,** such as allowing any signed-in user to read everything.
- **Trusting data the user sends,** for example a role field the browser can edit.
- **Exposing a service key** in front-end code.
- **No tests.** Policies that were never tested as a normal user are assumptions.

My guide to [API security basics](/blog/api-security-basics/) covers the related checks for the endpoints that sit in front of the database.

## Key takeaways

- Row-level security makes the database itself enforce who can see which records.
- It prevents the common "change the number in the address" data leak.
- It suits portals, multi-location dashboards, SaaS products and Supabase-style apps.
- Write the rules in plain English first, default to deny, and test as every role.
- Keep keys that bypass RLS on the server, never in the browser.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. If you are planning an app where different people must see different data, [book a free call](/#book) and we can map the rules before a line of code is written.
