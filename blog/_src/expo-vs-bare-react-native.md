title: Expo vs Bare React Native: Which Should Your App Use?
description: Expo vs bare React Native in plain words: what Expo adds, when you need custom native code, how builds and updates differ, and which to choose for your app.
date: 2026-12-10
category: Apps and systems
keywords: mobile app development frameworks, mobile app development for ios and android, mobile app development for startups, build an app for iphone, build an app for android, build an app for app store, app dev for ios, app dev for android, mobile app development services, app developer for ios
faq: What is the difference between Expo and bare React Native? || Expo is a framework and set of services on top of React Native that handles builds, device features and updates for you. Bare React Native means managing the iOS and Android native projects yourself, with more control and more maintenance.
faq: Can Expo apps use custom native code? || Yes. Modern Expo supports custom native modules and config plugins through development builds, so most apps no longer need to leave Expo to use native features.
faq: Do I need a Mac to build an Expo app for iPhone? || Not necessarily. Expo's cloud build service, EAS Build, can build iPhone apps on its own Macs. You still need an Apple Developer account to publish.
faq: Is Expo free? || The Expo framework is free and open source. Expo's cloud services such as EAS Build and EAS Update have free tiers with limits and paid plans for higher usage.
---
For most new business apps built with React Native, Expo is the better starting point, and bare React Native is worth it only when you have unusual native requirements or a team that already manages native iOS and Android projects. That is the short answer, and it reflects what the React Native project itself now recommends for new apps. This guide explains what the difference means for your budget, your timeline and your options later.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. Owners usually hear "Expo" from a developer in the first call and nod along. Here is what it actually means.

## What is Expo?

Expo is a framework and a set of tools built on top of React Native that takes care of the hardest parts of mobile development: building the app for each store, accessing device features like the camera, and shipping updates. Your developer still writes React Native code; Expo handles much of the plumbing around it.

Expo has three parts worth knowing:

- **The Expo SDK:** ready made modules for camera, location, notifications, file system, sensors and more.
- **Development builds and config plugins:** a way to add custom native code and settings without maintaining the native projects by hand.
- **EAS (Expo Application Services):** cloud services for building (EAS Build), submitting (EAS Submit) and updating (EAS Update) your app.

## What does "bare React Native" mean?

Bare React Native means your project contains the full native iOS and Android projects (the Xcode and Android Studio parts), and your developer manages them directly. Every native library, permission and build setting is configured by hand.

This gives full control, but it also means more work every time React Native, iOS or Android changes.

## Expo vs bare React Native: side by side

| Question | Expo | Bare React Native |
|---|---|---|
| Speed to first build | Fast | Slower setup |
| Building iPhone apps without a Mac | Yes, with EAS Build | Needs a Mac or other cloud CI |
| Custom native code | Yes, via development builds and config plugins | Yes, directly |
| Over the air updates | Built in with EAS Update | Possible with other tools |
| Upgrading React Native | Guided, usually smoother | Manual, often painful |
| Control over native projects | Generated for you | Full, hands on |
| Best for | Most business apps | Unusual native needs, existing native teams |

## Can Expo handle real business apps?

Yes. The old belief that "Expo is only for prototypes" is out of date. Expo used to be limited to the modules it shipped, and you had to "eject" to add anything else. That changed with development builds and config plugins, which let Expo apps include almost any native library.

Booking apps, ecommerce apps, internal staff tools, apps with payments, maps and notifications: these are comfortably within what Expo handles today.

## When should you choose bare React Native?

Choose bare React Native, or at least plan for heavy native work, when:

1. You depend on a native SDK that does not support Expo's config plugins and would be awkward to wrap, such as some hardware or industrial device kits.
2. Your company already has iOS and Android engineers who prefer to own the native projects.
3. You are adding React Native screens inside an existing native app (sometimes called brownfield).
4. You need very specific build pipelines that your security or compliance team controls.

Even in some of these cases, Expo's tools can still be used for parts of the project.

## How do over the air updates work, and are they allowed?

Over the air updates let you send changes to your app's JavaScript and images directly to users' phones, without a full store review. With Expo this is EAS Update. It is ideal for fixing a typo, a small bug or a layout issue quickly.

There are limits. Changes to native code still need a new store build. And Apple's and Google's rules do not allow you to use updates to change the app's main purpose or sneak in features that would not pass review. Use them for fixes and small improvements, and send bigger changes through the store.

## How does the choice affect cost?

The choice mostly affects time spent on setup, builds and upgrades rather than on features. Expo usually saves developer hours early on and during yearly upgrades. Cloud build services have usage based pricing, which is normally small compared with developer time.

Bare projects can cost more over the life of the app because each major React Native or OS upgrade takes longer. My [mobile app maintenance cost guide](/blog/mobile-app-maintenance-cost/) explains why upgrades are a big part of yearly costs.

## Questions to ask your developer

1. Are you starting with Expo? If not, what specific native need rules it out?
2. Which native libraries do we need, and do they work with Expo development builds?
3. Will you use EAS Build and EAS Update, and what do they cost at our size?
4. Who owns the Expo account, Apple account and Google account? (Your business should.)
5. How will upgrades be handled when React Native and Expo release new versions?

## A practical way to decide

1. List every device feature and third party SDK your app needs.
2. Check each one for Expo support or a config plugin.
3. If everything is covered, start with Expo.
4. If one item is not, ask whether a custom module in a development build solves it.
5. Only if several critical pieces need deep native work, consider bare from day one.

## Mistakes to avoid

- Choosing bare because "Expo is for beginners", based on old information.
- Using over the air updates to ship features that should go through review.
- Letting the Expo, Apple or Google accounts live under the developer's personal login.
- Never upgrading the Expo SDK, then facing several versions of changes at once.

## Key takeaways

- Expo is a framework and toolset on top of React Native, recommended for most new apps.
- Modern Expo supports custom native code through development builds and config plugins.
- EAS lets you build iPhone apps without owning a Mac and push small updates quickly.
- Bare React Native suits unusual native SDKs, existing native teams and brownfield apps.
- Keep every account in your business's name.

For the wider picture on React Native itself, read my [React Native app development guide](/blog/react-native-app-development/). If you want help choosing a setup for your app, [book a free call](/#book) and we will go through your feature list together.
