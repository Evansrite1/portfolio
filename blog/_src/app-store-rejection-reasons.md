title: App Store Rejection Reasons and How to Fix Them
description: The common App Store and Google Play rejection reasons explained in plain words, with fixes for crashes, missing logins, privacy issues, payments and thin apps.
date: 2026-12-10
category: Guides
keywords: build an app for app store, app developer apple, app developer for apple, app developer for ios, app developer for android, build an app for iphone, ios app developer, mobile app development services, build an app with ai, can i develop an app on my own
faq: What is the most common reason apps get rejected by Apple? || Most rejections come from basic problems: crashes or broken features during review, missing demo login details, incomplete store information, and privacy details that do not match what the app does. These are usually quick to fix.
faq: Can I appeal an App Store rejection? || Yes. You can reply to the reviewer in App Store Connect to explain or ask for clarification, and you can file a formal appeal with the App Review Board if you believe the rule was applied wrongly. Fixing the issue is usually faster.
faq: Why would Apple reject an app that is just a website? || Apple's guidelines expect apps to offer real app functionality. An app that only wraps a mobile website with no native features or added value is often rejected as having minimal functionality.
faq: How long after fixing a rejection can I resubmit? || You can resubmit as soon as the fix is ready. A resubmitted app goes back into the review queue, and many are reviewed again within a few days.
---
Apps are most often rejected for simple, fixable reasons: the app crashed or a button did nothing during review, the reviewer could not log in, the store details were incomplete, or the privacy information did not match what the app collects. Fewer rejections are about deep policy issues like payments or content. A rejection email is annoying, but it is rarely the end of the road. I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and this guide explains the common rejection reasons for Apple's App Store and Google Play, and what to do about each.

## What does an app rejection actually mean?

A rejection means a reviewer found something that breaks a store rule, and your app will not go live until you fix it or explain it. It does not mean your account is in trouble. You get a message citing the guideline number, sometimes with screenshots, and you can reply or resubmit.

Read the message twice before reacting. Reviewers often point at one problem when the real cause is another, for example "the app does not load content" when the actual issue is that the test server was down.

## The most common rejection reasons

| Reason | What it looks like | Usual fix |
|---|---|---|
| Crashes and bugs | App closes on launch or a feature fails | Test the exact release build on real devices |
| Reviewer cannot log in | "We were unable to sign in" | Give a working demo account in reviewer notes |
| Incomplete information | Placeholder text, broken links, missing support URL | Finish the listing and test every link |
| Privacy mismatch | Data collected that is not declared | Update privacy forms and policy to match |
| Minimum functionality | App is just a website in a frame | Add real app value or ship a web app instead |
| Payments | Digital goods sold outside store billing | Use in app purchase where the rules require it |
| Permissions | Camera or location asked with no clear reason | Explain the purpose in the permission prompt |
| Misleading metadata | Screenshots show features that do not exist | Use real screens from the current build |
| Account deletion | No way to delete an account created in the app | Add in app account deletion |

## Why do apps crash during review but not for me?

Apps crash during review because the reviewer uses a clean device, a different network and the release build, while you tested the debug build on your own phone with data already loaded. The difference hides bugs.

Before you submit:

1. Install the actual release build through TestFlight or Play internal testing.
2. Delete the app, reinstall it and go through first time sign up as a new user.
3. Test on Wi-Fi and on mobile data, and with a weak connection.
4. Test on an older phone and on an iPad if your iPhone app can run there.
5. Make sure the backend server, test accounts and any payment sandbox will be up all week.

## What if the reviewer could not log in?

If the reviewer could not log in, you need to give them a working demo account and clear instructions. This is one of the most avoidable rejections.

Create a demo account that never expires, has sample data in it, and skips any one time code sent to a phone the reviewer does not have. Put the username, password and a short "how to see the main features" note in the review notes field. If your app is only for invited business users, say so and explain what the reviewer should see.

## Is a "website in an app" allowed?

A pure website wrapper is often rejected on Apple for minimum functionality. Apple wants apps to feel like apps: offline behaviour, notifications, device features or a clearly better experience than the browser.

You have two honest options. Add real app features such as push notifications, offline access, camera or saved data. Or accept that a web app is the right product for now. A [progressive web app](/blog/pwa-vs-native-app/) can be installed from the browser without any store review at all. I see founders spend weeks fighting this rejection when the web app would have served their customers fine.

## How do payment rules cause rejections?

Payment rejections happen when an app sells digital content or features without using the store's own billing system where the rules require it. Subscriptions, premium unlocks, in game coins and paid digital content usually fall into this.

Physical goods and real world services, like a food order, a taxi ride or a salon booking, normally use your own payment provider such as Stripe or Paystack. The rules have exceptions that vary by country and have changed in recent years, so check the current guidelines before you design your pricing, not after the rejection.

## Privacy and data rejections

Privacy rejections happen when what you declare differs from what the app does. Every analytics tool, crash reporter, ad library and chat widget can collect data, and you must declare it.

A short checklist:

- List every third party library in the app and what it collects.
- Make the privacy policy describe the app, not a different website.
- If users can create an account in the app, they must be able to delete it from inside the app.
- Ask for permissions only when needed, with a clear reason ("We use your camera to scan the QR code on your table").
- On iOS, if you track users across other apps and sites, you must ask permission first.

My [mobile app security guide](/blog/mobile-app-security/) goes deeper on handling customer data safely.

## Google Play rejections are different

Google Play rejections more often come from policy forms and sensitive permissions than from human testing of features. Common ones include an incomplete data safety form, requesting background location or SMS access without a strong reason, missing a privacy policy, and target API level rules that require apps to stay current with recent Android versions.

Google can also suspend apps after they go live if a policy issue is found later, so keep the forms accurate whenever the app changes.

## How to respond to a rejection

1. **Read the full message and screenshots.** Identify the guideline number.
2. **Reproduce the issue** on a clean device using the reviewer's described steps.
3. **Fix it, or prepare a clear explanation** if you believe the reviewer misunderstood.
4. **Reply in the review center** with a short, polite note: what you changed and where to see it.
5. **Resubmit.** Do not change unrelated things in the same build; it gives the reviewer new things to question.
6. **Appeal only if needed.** If you are confident a rule was applied wrongly, use the formal appeal route.

## Can I build and submit an app on my own?

You can, especially with AI builders and no code tools, and many people do. The rejections above are where self built apps most often get stuck, because the tools make the app but not the paperwork, the testing or the policy decisions. If you have been rejected twice for the same thing, a developer who has shipped apps before can usually spot the cause quickly. Part of my Upwork work has been fixing apps built on Bubble and with AI tools, and the hold ups are often in exactly these areas. My [app store submission guide](/blog/app-store-submission-guide/) covers the full process from the start.

## Key takeaways

- Most rejections are about crashes, logins, incomplete listings and privacy forms, not deep policy.
- Always test the release build on a clean device and give reviewers a demo login.
- A website wrapped in an app often fails Apple review; add real value or ship a web app.
- Digital goods usually need store billing; real world services usually do not.
- Reply politely, fix only what was flagged, and resubmit quickly.

If your app keeps bouncing and you want a fresh pair of eyes on the build and the listing, [book a free call](/#book). Bring the rejection message and we will work out what the reviewer actually needs.
