title: Offline First Apps: When Your App Must Work Without Internet
description: What an offline first app is, which businesses need one, how syncing works when the connection returns, and what to ask a developer before you build one.
date: 2026-12-10
category: Apps and systems
keywords: mobile app development for small business, mobile app development for enterprise, mobile app development for healthcare, mobile app development frameworks, mobile app development services, build an app for phone, build an app for android, app developer for android, mobile app development for iot, app developer nigeria, mobile app developer nigeria
faq: What is an offline first app? || An offline first app saves data on the device first and syncs with the server when a connection is available. Users can keep working with no internet, and their changes upload automatically later.
faq: Can a web app work offline? || Yes. A progressive web app can cache its screens and store data in the browser so it keeps working offline. Store apps built with Flutter or React Native can also work offline using a local database.
faq: What happens if two people edit the same record offline? || The app needs a conflict rule. Common choices are last change wins, merging field by field, or flagging the conflict for a person to resolve. Decide this with your developer before building.
faq: Does offline support make an app more expensive? || Usually yes, because the app needs a local database, a sync process and conflict handling. The extra cost is worth it when staff or customers regularly lose connection and the work cannot wait.
---
An offline first app is an app that saves everything on the phone or computer first and syncs with the server whenever a connection is available, so people can keep working with no internet at all. Field teams, clinics, schools, churches, warehouses and shops in areas with patchy data often need exactly this. If your staff say "the app froze, I lost the form", offline first is probably what you are missing.

## What does offline first actually mean?

Offline first means the app treats no connection as normal, not as an error. Every screen reads from and writes to a local database on the device. A background process sends changes to the server and pulls updates down whenever the internet is available.

Compare this to a typical online only app. It asks the server for every screen. When the connection drops, you get a spinner, an error, or a form that loses everything you typed.

There is a middle level too, often called offline tolerant: the app shows the last loaded data and queues a few actions, but cannot do much without a connection. That is enough for some apps and much cheaper to build.

## Which businesses need an offline first app?

You need offline first when the work happens where the internet is unreliable and the work cannot wait. Typical cases:

- **Field service teams** filling in inspection forms, job checklists and photos on site, in basements or rural areas.
- **Health outreach and clinics** recording patient visits where the network is weak.
- **Sales reps and delivery drivers** taking orders and proof of delivery on the road.
- **Schools and churches** taking attendance in halls with poor signal.
- **Warehouses and shops** counting stock in back rooms.
- **Events** checking in guests or scanning tickets where hundreds of phones crowd one mast.

If your users are always in an office on good Wi-Fi, you probably do not need it.

## A real example from my own work

I build software for a living, and one of my own apps, [Presenter](/tools/second-screen-presenter/), is a church and event presentation app for Windows and Mac that works with no internet. That was a deliberate choice: many churches have weak or no internet, and a projector that freezes in the middle of a song is not acceptable. Everything the operator needs (Bible text, songs, media) lives on the computer.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and that experience shapes how I scope apps for clients. The first question is always: where will people be standing when they use this?

## How does syncing work when the internet comes back?

Syncing works by keeping a list of changes made offline and sending them to the server in order when the connection returns, then pulling down anything that changed on the server. Done well, the user never notices.

The steps behind the scenes:

1. The user saves a record. It goes into the local database with a "not yet synced" flag.
2. The app watches the connection. When it is back, it sends pending changes.
3. The server accepts each change, records it, and replies with the official version.
4. The app downloads updates other people made since the last sync.
5. The app marks local records as synced and shows a quiet "all saved" indicator.

Photos and files need extra care. They are large, so they should upload in the background, resume if interrupted, and not block the rest of the sync.

## What happens when two people change the same thing?

When two people change the same record offline, the app needs a conflict rule that you choose in advance. There is no automatic right answer; it depends on the business.

| Conflict rule | How it works | Good for |
|---|---|---|
| Last change wins | The most recent edit overwrites | Simple notes, settings |
| Field level merge | Different fields from each edit are combined | Customer records, job details |
| Append only | Nobody edits; each person adds new entries | Attendance, logs, stock counts |
| Manual review | Conflicts are flagged for a supervisor | Money, medical or legal records |

Append only is underrated. Instead of editing a stock count, each person records "counted 12 on shelf B". The totals are calculated from all entries, and conflicts mostly disappear.

## Which tools are used to build offline first apps?

Most modern frameworks can build offline first apps; the important part is the local database and the sync design. Common pieces include:

- **Local databases on the device**, such as SQLite (used by many Flutter and React Native apps) or IndexedDB in the browser.
- **Sync capable backends**, such as Firebase's offline persistence, Supabase with a sync layer, CouchDB with PouchDB, or a custom sync API.
- **Service workers** for web apps, which cache pages so a [progressive web app](/blog/pwa-vs-native-app/) opens with no connection.

A custom sync API gives the most control and is common for business apps with specific rules. Ready made sync tools save time but can tie you to one provider.

## Questions to ask a developer before building

1. Which screens must work fully offline, and which can show "connect to continue"?
2. How long might users be offline: minutes, hours or days?
3. What is the conflict rule for each type of record?
4. How will large photos and files upload on slow connections?
5. How does the user know what has and has not synced?
6. What happens if a phone is lost before it syncs?
7. How is data on the device protected if the phone is stolen? (See my [mobile app security guide](/blog/mobile-app-security/).)

## How to test an offline app properly

Testing offline apps means deliberately breaking the connection in messy ways, not just switching on airplane mode once.

- Fill in a long form, go offline halfway, close the app, reopen it.
- Take ten photos offline, then reconnect on a weak signal.
- Have two testers edit the same record offline and reconnect in different orders.
- Leave a phone offline for two days, then sync.
- Test on a cheap phone with little storage.

## Mistakes to avoid

- Calling an app "offline" when it only shows a cached home screen.
- Leaving conflict rules to the developer's guess.
- Hiding sync status so users do not know if their work was saved.
- Uploading big photos in the same request as small form data.
- Storing sensitive data unencrypted on devices that leave the building.

## Key takeaways

- Offline first apps save to the device first and sync later, so work never stops.
- You need one if staff or customers regularly work with weak or no signal.
- Decide conflict rules per record type; append only logs avoid many conflicts.
- Photos need background, resumable uploads.
- Test with real bad connections, not just airplane mode.

If your team keeps losing work because the signal drops, [book a free call](/#book). Tell me where your people work and what they record, and I will tell you honestly whether you need full offline support or something simpler.
