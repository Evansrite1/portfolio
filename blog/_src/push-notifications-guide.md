title: Push Notifications for Business Apps: A Practical Guide
description: How push notifications work for a business app, which messages customers welcome, how often to send them, and how to avoid annoying people into uninstalling.
date: 2026-12-10
category: Apps and systems
keywords: mobile app development for small business, mobile app development for ecommerce, mobile app development services, app developer for small business, mobile app development for ios and android, build an app for phone, create an app for small business, mobile app development frameworks
faq: What is a push notification? || A push notification is a short message an app sends to a phone's lock screen or notification tray, even when the app is closed. The user must allow notifications, and they can turn them off at any time.
faq: How many push notifications should a business send? || As few as still do the job. Transactional alerts like order updates can go out whenever needed. Marketing messages should be rare and relevant, often no more than one or two a week, and many businesses do better with less.
faq: Do push notifications cost money? || Sending through Apple's and Google's push services is free. Costs come from the developer time to set them up and any third party messaging platform you use for scheduling, segments and analytics.
faq: Can a website send push notifications? || Yes. Modern browsers support web push, including installed web apps on iPhone in recent iOS versions. Users must still give permission, and support varies by browser and device.
---
A push notification is a short message your app sends to a customer's phone, even when the app is closed, and for a business it works best for timely, useful alerts such as "your order is ready" or "your appointment is tomorrow at 10". Used well, notifications bring customers back without paying for ads. Used badly, they are the fastest way to get your app deleted. This guide explains how they work, which ones customers welcome, and how to set them up properly.

## How do push notifications work?

Your server sends a message to Apple's or Google's push service, which delivers it to the right phone. The app registers each phone and gets a unique token, your backend stores that token against the customer, and when something happens you send a message to that token.

In plain terms there are three parts:

1. **The app** asks permission and registers the phone.
2. **Your backend** decides who gets what and when.
3. **The push service** (Apple Push Notification service for iPhone, Firebase Cloud Messaging for Android and often both) carries the message.

Most apps built with Flutter or React Native use Firebase Cloud Messaging or a service such as OneSignal or Expo's push service, which hide the differences between iPhone and Android.

## Which notifications do customers actually want?

Customers welcome notifications that tell them something about their own order, booking or account, at the moment it matters. They tolerate a small number of genuinely relevant offers. They resent generic marketing.

Here is how I sort notifications with clients:

| Type | Examples | Frequency | Customer reaction |
|---|---|---|---|
| Transactional | Order confirmed, driver nearby, payment received | Whenever it happens | Welcome |
| Reminders | Appointment tomorrow, class starts in 1 hour, renew membership | Tied to a real event | Usually welcome |
| Account | Password changed, new login, low balance | Whenever it happens | Expected |
| Personal offers | Reward unlocked, favourite item back in stock | Occasional | Welcome if relevant |
| Broadcast marketing | "Big sale this weekend!" to everyone | Rare | Often ignored or resented |

If most of your planned notifications sit in the last row, rethink the plan.

## When should an app ask for notification permission?

Ask for permission at the moment the customer can see why they need it, not on the first screen. On iPhone, the system asks once; if the person taps "Don't Allow", getting them back means a trip into Settings that most people never make.

A better flow:

1. Let the customer use the app first.
2. When they place an order or book a slot, show your own friendly screen: "Want a message when your order is ready?"
3. Only if they tap yes, trigger the system permission prompt.

Android now also requires apps to ask for notification permission on recent versions, so the same thinking applies to both platforms.

## How often should you send push notifications?

Send transactional messages whenever they are needed and keep marketing messages rare, often no more than one or two a week and sometimes far fewer. The right number depends on how often customers deal with you. A daily coffee shop can send more than a quarterly service business.

Watch two numbers after every campaign: how many people opened the app from it, and how many turned notifications off or uninstalled in the following days. If the second number jumps, you are sending too much or the wrong thing.

## Writing notifications that get opened

A notification is a few words on a lock screen. Treat each one like a headline.

- **Lead with the useful part.** "Your table is ready" not "Update from Mama's Kitchen".
- **Be specific.** "Your 3pm cut with Tunde is tomorrow" beats "Reminder: you have an appointment".
- **Make it personal where you can**, using the customer's name, order or saved item.
- **Link to the right screen.** Tapping "your order is ready" should open that order, not the home page. Developers call this deep linking.
- **Respect time zones and quiet hours.** No offers at 2am.

## Should you use segments and automation?

Yes, once the basics work. Segments let you send a message only to people it applies to, for example customers who ordered in the last month, or members whose subscription ends this week. Automation sends messages based on behaviour, like a reminder when someone leaves an item in their cart.

Start with three automated messages that clearly help the customer: a booking reminder, an order status update, and a "we miss you" note after a long gap with a real reason to come back. Add more only when those perform.

## Push vs SMS vs email vs WhatsApp

Push is free to send but only reaches people who installed your app and allowed notifications. SMS reaches almost anyone but costs per message. Email is cheap and good for receipts and longer content. WhatsApp is where many customers in Africa, the Gulf and elsewhere already live, and the WhatsApp Business Platform supports approved templates for alerts.

Many businesses use a mix: push for app users, WhatsApp or SMS for important reminders, email for receipts. My [WhatsApp chatbot guide](/blog/whatsapp-chatbot-business/) covers the WhatsApp side.

## What about websites and web apps?

Websites can send web push notifications too, after the visitor allows them. Installed web apps on iPhone can receive them in recent iOS versions, and Android browsers have supported them for years. If you are deciding between a store app and a web app, notifications are no longer a reason on their own to go native. See [PWA vs native app](/blog/pwa-vs-native-app/).

## What it takes to build push notifications

For a developer, adding basic push notifications to an app is a well understood task. The work that takes time is everything around it:

- Storing tokens safely against each customer and removing dead ones.
- An admin screen so your team can send a message without calling the developer.
- Rules for transactional messages triggered by your backend.
- Deep links into the right screens.
- Tracking opens and opt outs.

If you are planning an app, list your first five notifications in your brief. It helps your developer scope the backend and keeps the whole team honest about what you will send.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. When I scope apps, the notification list is often what reveals whether the business really needs a store app or would be better served by WhatsApp messages and a good website.

## Mistakes to avoid

- Asking for permission on the first screen before the customer trusts you.
- Sending the same promotion to everyone.
- Notifications that open the home screen instead of the relevant page.
- No admin tool, so every message needs a developer.
- Ignoring opt out numbers after campaigns.

## Key takeaways

- Push notifications are free to send and work best for timely, personal updates.
- Ask for permission in context, after the customer sees the value.
- Keep marketing pushes rare and specific; watch opt outs after each one.
- Deep link every notification to the screen it talks about.
- Combine push with WhatsApp, SMS or email based on where your customers are.

If you are planning an app and want help deciding which notifications are worth building, [book a free call](/#book) and we can sketch the list together.
