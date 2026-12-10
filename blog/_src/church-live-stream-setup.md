title: Church Live Stream Setup: A Practical Guide
description: A simple, practical church live stream setup guide: cameras, audio, internet, streaming software, lyrics on stream, volunteer roles and a Sunday checklist.
date: 2026-12-10
category: Guides
keywords: church live stream setup, church streaming, church presentation software, church projection software, church management software, second screen, song lyrics, bible verses, works offline, windows and mac
faq: What do I need to live stream church services? || At minimum: a camera or good phone, clean audio from the sound desk, a computer with streaming software such as OBS Studio, a stable upload connection, and a YouTube or Facebook account to stream to. Lyrics and scripture overlays are a common next step.
faq: How much upload speed does a church live stream need? || A steady upload of several megabits per second is needed for good HD streaming, and more for higher quality or multiple destinations. Test with a speed test during service time and stream at a lower quality if the connection is weak.
faq: Why does our church live stream sound bad? || Usually because the stream uses a camera microphone instead of a feed from the sound desk, or the desk mix is set for the room rather than the stream. A separate stream mix or an audio interface from the desk fixes most problems.
faq: Can we show song lyrics on the live stream? || Yes. Presentation software can send lyrics and Bible verses to the stream as an overlay or lower third, often through a second output or an NDI or browser source in your streaming software. Make sure your licence covers streaming lyrics.
---
A church live stream setup needs five things working together: a camera, clean audio from the sound desk, a computer running streaming software, a steady internet upload, and a platform like YouTube or Facebook to stream to. Sound quality and a reliable connection matter more than expensive cameras. This guide walks through each part, a simple starter setup, how to get lyrics and scripture onto the stream, and a checklist your volunteers can use every Sunday.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. I built [Presenter](/tools/second-screen-presenter/), a church and event presentation app, with the realities of church media teams in mind: old laptops, tight budgets and volunteers who rotate every week.

## What equipment does a church live stream need?

You can start with a modest kit and upgrade over time. Here is a typical path:

| Part | Starter | Step up | Notes |
|---|---|---|---|
| Camera | A recent phone on a tripod | One or two cameras with HDMI out | Phones need power and a stable mount |
| Video capture | Phone streaming app or USB webcam | HDMI to USB capture device | Lets the computer see the camera |
| Audio | Feed from the sound desk aux out | Audio interface with a separate stream mix | The biggest quality upgrade |
| Computer | Any reasonable laptop | Dedicated streaming PC | Streaming plus overlays needs a decent processor |
| Software | OBS Studio (free) | OBS with scenes, or a hardware switcher | Switch between cameras and slides |
| Internet | Venue broadband | Wired connection, backup mobile data | Wired beats Wi-Fi every time |
| Platform | YouTube or Facebook | Both, via a multistream service | Check platform rules for music |

## Why is audio more important than video?

People will watch a slightly soft picture for an hour, but they will leave within minutes if they cannot hear the sermon or the music is distorted. The most common mistake is using the camera's built in microphone, which picks up room echo, coughs and fans.

Take a feed from the sound desk instead. Better still, create a separate mix for the stream. The room mix is balanced for people in the building, where drums and amplifiers are loud already; a stream mix often needs more vocals, more of the preacher and a little room microphone for atmosphere.

## How much internet do you need?

You need a stable upload connection, not just a fast download. For HD streaming, a steady upload of several megabits per second is a sensible minimum, with headroom. Run a speed test during service time, when phones in the building may be using the same network.

Practical tips:

1. Use a network cable for the streaming computer, not Wi-Fi.
2. Keep the congregation off the streaming network if you can, using a separate guest Wi-Fi.
3. Set the stream quality below your measured upload so there is room for dips.
4. Keep a mobile data hotspot ready as a backup.

## Which streaming software should a church use?

OBS Studio is the most common free choice. It runs on Windows, Mac and Linux, lets you build scenes (camera only, camera with lyrics, slides full screen, countdown), and streams to YouTube, Facebook and others. Paid tools and hardware switchers make operation simpler for volunteers but cost more.

Whatever you choose, build a small set of named scenes so the operator only clicks between a handful of options during the service.

## How do you get lyrics and Bible verses on the stream?

You send the output of your presentation software into your streaming software, usually as a lower third overlay over the camera. Common methods:

- **A second display output** from the presentation computer, captured into the streaming computer.
- **NDI**, a network video standard that lets one computer send video to another over the local network.
- **A browser source** in OBS, if the presentation app offers a web output.
- **Running both on one computer,** possible on a strong machine but riskier.

Lower thirds (text across the bottom third) work better on stream than full screen lyrics, because people at home still want to see the worship team.

For choosing presentation software, my [church presentation software guide](/blog/church-presentation-software/) and the newer [worship lyrics software guide](/blog/worship-lyrics-software/) go into detail.

## What about music licensing for streaming?

Streaming songs needs the right licence, and it is separate from the licence to project lyrics in the building in many countries. Many churches hold a licence like CCLI's streaming licence for this. YouTube and Facebook may also mute or flag streams when they detect copyrighted recordings. Check the rules in your country and keep your licence details up to date.

## Who does what on Sunday?

Clear roles stop panic. Even a small team benefits from naming them:

- **Stream operator:** switches scenes, watches the stream preview and the chat.
- **Presentation operator:** runs lyrics, verses and announcements.
- **Sound engineer:** looks after the room mix and the stream mix.
- **Camera operator:** if you have moving cameras.

In small churches, one person may cover two roles. That is fine, as long as the presentation and the stream are set up to need very few clicks.

## Sunday live stream checklist

1. Power on everything 45 minutes before service.
2. Check the internet speed and switch to the wired connection.
3. Open the streaming software and confirm the correct scenes.
4. Check the camera framing and focus.
5. Check audio levels on the stream, using headphones, not the room speakers.
6. Load the order of service in the presentation app and test a lyric slide on the stream.
7. Start the stream 5 to 10 minutes early with a countdown or welcome slide.
8. Watch the live stream on a phone to check what viewers actually see and hear.
9. After service, end the stream, save the recording and note any problems for next week.

## Mistakes to avoid

- Using the camera microphone instead of the sound desk.
- Streaming over the same Wi-Fi the whole congregation uses.
- Full screen lyrics that hide the worship team for the entire service.
- No headphones for the stream operator.
- Never watching the actual stream to see what viewers experience.
- Forgetting the streaming licence.

## Key takeaways

- Audio from the sound desk matters more than camera quality.
- A wired, stable upload connection is essential; keep a backup.
- OBS Studio is a solid free starting point; build a few simple scenes.
- Send lyrics and verses to the stream as lower thirds.
- Give volunteers clear roles and a repeatable checklist.

If your church wants help with a custom streaming or presentation setup, or software that fits the way your team works, [book a free call](/#book) and we can talk it through.
