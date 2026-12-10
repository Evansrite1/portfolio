title: How to Submit an App to the App Store and Google Play
description: A clear, step by step app store submission guide: accounts, listings, screenshots, privacy forms, testing and what to expect from Apple and Google review.
date: 2026-12-10
category: Guides
keywords: build an app for app store, app developer program, app developer apple, app developer for apple, how to get a developer apple id, where to find developer in play store, mobile app development for ios and android, build an app for iphone, build an app for android, mobile app development services, app developer for small business
faq: How long does it take to get an app approved on the App Store? || Apple usually reviews apps within a few days, often faster. First submissions take longer in practice because rejections for missing details are common, so plan for at least a week or two before your launch date.
faq: Do I need my own developer account or can my developer use theirs? || Publish under your own business account. If the app lives in your developer's account, you do not fully own its listing, reviews or update rights. Your developer can be added as a team member.
faq: What do I need before submitting an app to Google Play? || A Google Play developer account, a signed app bundle, a store listing with icon, screenshots and description, a privacy policy link, the data safety form, a content rating, and any required testing period for new personal accounts.
faq: Why do I need a privacy policy for my app? || Both Apple and Google require a privacy policy link for apps, and you must also describe what data the app collects in their privacy forms. The policy must match what the app actually does.
---
To submit an app to the App Store and Google Play, you need a developer account on each store, a finished build signed for release, a complete store listing with screenshots and a privacy policy, the store's privacy and content forms filled in honestly, and then you wait for review. Most delays come from missing paperwork, not code. I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and this guide lists everything in the order you will need it, so your launch date does not slip by two weeks because of a screenshot size.

## Who should own the developer accounts?

Your business should own both developer accounts, and your developer should be invited as a team member. This is the single most important step, and it is the one people skip.

If your app is published under a freelancer's or agency's account, they control the listing, the reviews and the ability to push updates. If you part ways, moving the app can be slow. Open the accounts in your company's name, using a company email that more than one person can reach.

- **Apple Developer Program:** yearly fee. Organisations need a D-U-N-S number (a free business identifier) to enrol as a company, which can take days to arrive. Start this early.
- **Google Play Console:** one time registration fee. Google verifies your identity and, for organisations, your business details. New personal accounts may have to run a closed test with real testers for a set period before going public, so check the current rule when you sign up.

## What do you need before you submit?

You need the build, the listing assets and the legal details ready at the same time. Here is the checklist I give clients:

| Item | Apple App Store | Google Play |
|---|---|---|
| Developer account | Yes, yearly | Yes, one time fee |
| App icon | 1024 x 1024 px, no transparency | 512 x 512 px |
| Screenshots | Required for the iPhone sizes Apple currently asks for (and iPad if supported) | At least 2 phone screenshots |
| Short description | Subtitle (30 characters) | Short description (80 characters) |
| Full description | Yes | Yes |
| Privacy policy URL | Yes | Yes |
| Privacy forms | App Privacy "nutrition label" | Data safety form |
| Age rating | Questionnaire | Content rating questionnaire |
| Login for reviewers | Demo account if the app needs sign in | Same |
| Support contact | Support URL | Email address |

Sizes and limits change, so your developer should confirm the current numbers in each console on the day.

## How do you submit an app to the App Store, step by step?

You upload a release build from Xcode or a build service, fill in the listing in App Store Connect, and press submit for review. In detail:

1. **Create the app record** in App Store Connect with its name, bundle ID and primary language. The name must be unique on the store.
2. **Upload the build.** Your developer archives the app and uploads it. A Mac is needed at this stage, or a cloud build service that uses one.
3. **Test with TestFlight.** Invite yourself and a few staff. Use the app for real tasks for a few days.
4. **Fill in the listing:** description, keywords, screenshots, support URL, privacy policy URL.
5. **Complete App Privacy.** List every type of data the app collects, including data collected by analytics or crash reporting tools inside it.
6. **Add reviewer notes and a demo login.** If a reviewer cannot get past the sign in screen, you will be rejected.
7. **Choose release type:** automatic after approval, or manual so you can launch on a chosen day.
8. **Submit and watch your email.** Answer reviewer questions quickly and politely in the Resolution Center.

## How do you publish an app on Google Play?

You upload a signed app bundle to the Play Console, set up the store listing and policy forms, release to a testing track, then promote it to production. In detail:

1. **Create the app** in Play Console and accept the declarations.
2. **Set up app signing.** Google Play App Signing manages the release key; keep the upload key safe and backed up.
3. **Upload the app bundle** to internal testing first. This is the fastest way to install the real build on staff phones.
4. **Complete the policy section:** privacy policy, data safety, content rating, target audience, ads declaration, and any permissions declarations (location in the background and SMS access get extra scrutiny).
5. **Build the store listing** with icon, feature graphic, screenshots and descriptions.
6. **Run closed or open testing** if required for your account type.
7. **Promote to production** and choose a staged rollout, for example a small share of users first, so a bad bug does not hit everyone.

## How long does app review take?

Both stores usually review within a few days, but you should plan for longer the first time. A first submission often goes back and forth once or twice over missing details. Updates to an existing app tend to move faster.

My rule: set your public launch date at least two weeks after your first submission. If you are approved early, use manual release and launch on the day you planned. The reasons apps bounce are common enough that I wrote a separate guide on [app store rejection reasons](/blog/app-store-rejection-reasons/).

## Writing a store listing people actually read

The listing is a sales page, not a technical description. People look at the icon, the first two screenshots and the first line of text, then decide.

- **Lead with the outcome.** "Book your next cut in 20 seconds" beats "A booking application for barbershops".
- **Make screenshots tell a story.** Screen one shows the main benefit, screen two the main action, screen three proof such as rewards or history. Add a short caption on each.
- **Use the words customers search for** in your title, subtitle and description, without stuffing.
- **Keep the support link working.** A dead support page can itself cause a rejection.

## What happens after approval?

After approval the work shifts to updates, reviews and keeping up with store rules. Apple and Google release new system versions every year and regularly raise the minimum target versions apps must support. An app nobody updates eventually gets warnings or is hidden from new users.

Plan for:

- A small update every few months, even if only to keep libraries current.
- Replying to store reviews, especially bad ones.
- Keeping the privacy forms true whenever you add a new tool, such as analytics or a chat widget.

My guide on [mobile app maintenance cost](/blog/mobile-app-maintenance-cost/) covers what that ongoing work looks like.

## Mistakes to avoid

- Publishing under your developer's personal account.
- Starting the Apple organisation enrolment the week before launch.
- No demo login for the reviewer.
- A privacy policy copied from another site that does not match your app.
- Announcing a launch date before approval.
- Losing the Android upload key because it lived only on one laptop.

## Key takeaways

- Open both developer accounts in your business name and add your developer as a team member.
- Prepare icon, screenshots, descriptions, privacy policy and privacy forms before the build is finished.
- Always give reviewers a working demo login.
- Test the real build with TestFlight and Play internal testing first.
- Allow two weeks between first submission and public launch.

If you have an app that is nearly ready and you want someone to check the submission before it goes in, or to build the app from the start, [book a free call](/#book) and we can go through your listing together.
