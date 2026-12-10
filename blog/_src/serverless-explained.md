title: Serverless Explained: What It Means for Your Web App
description: Serverless explained in plain words: how serverless functions work, what they cost, where they shine, their real limits, and whether your app should use them.
date: 2026-12-10
category: Apps and systems
keywords: serverless explained, what is serverless, serverless functions, serverless vs server, serverless cost, aws lambda, edge functions, web app development, build a web app, build a web application, saas development, api integration, workflow automation
faq: What does serverless mean? || Serverless means your code runs on servers managed entirely by a cloud provider. You do not set up, patch or scale them; you upload code, it runs when triggered, and you usually pay only for the time it runs.
faq: Is serverless cheaper than a normal server? || For apps with uneven or low traffic, usually yes, because you pay nothing while idle. For constant, heavy workloads, an always-on server can be cheaper. The answer depends on your traffic pattern.
faq: What are the downsides of serverless? || Cold starts can add a short delay to the first request after idle time, functions have time and memory limits, long-running jobs need other tools, and costs can be harder to predict when traffic spikes.
faq: Is serverless secure? || The provider handles server patching, which removes a whole category of work. You are still responsible for your code, permissions, secrets and data, exactly as with any other app.
---
Serverless means your app's code runs on servers that a cloud provider manages completely: you write functions, the provider runs them when something triggers them, scales them automatically and usually charges only for the time they actually run. There are still servers, you just never see, patch or size them.

For many small business websites and web apps, serverless is a sensible default. For some workloads it is the wrong tool. This guide explains the difference in plain words.

## How does serverless work?

You write small pieces of code called functions, each doing one job, such as "save this booking" or "send this receipt". Each function is triggered by an event: a web request, a scheduled time, a file upload or a message from another system.

When the event happens, the provider starts the function, runs it, and shuts it down when it is done. If a thousand events arrive at once, the provider runs many copies in parallel. If nothing happens all night, nothing runs and nothing is charged for compute.

Common serverless platforms include AWS Lambda, Google Cloud Run functions, Azure Functions, Cloudflare Workers, and the functions built into hosting platforms such as Vercel and Netlify.

## What is the difference between serverless and a traditional server?

A traditional server runs all the time, whether busy or idle, and someone must size it, patch it and scale it. Serverless runs only on demand and the provider handles the rest, in exchange for some limits on how your code can run.

| | Traditional server | Serverless functions |
|---|---|---|
| Running time | Always on | Only when triggered |
| Scaling | You plan and configure it | Automatic |
| Patching the operating system | Your job (or your host's) | Provider's job |
| Billing | Fixed monthly, whatever the traffic | Per request and run time |
| Long jobs | No limit | Time limits per run |
| First request after idle | Instant | Can have a short cold-start delay |
| Best for | Steady heavy workloads, long processes | Uneven traffic, APIs, scheduled tasks, webhooks |

## What is serverless good for in a small business app?

Serverless suits work that comes in bursts: form submissions, API endpoints, payment webhooks, scheduled reports, image resizing and automation tasks. These are exactly the jobs most small business apps do.

Examples that fit well:

- **Contact and booking forms** that save data and send notifications.
- **Payment webhooks** that confirm an order when the payment provider says it succeeded.
- **Scheduled jobs** such as a nightly summary email or weekly report.
- **API integration** glue that moves data between a CRM, a booking tool and a spreadsheet.
- **Image and file processing** after an upload.
- **AI features** that call a language model and return the answer.

The booking flow on the [Common Ground Engineering site](/work/cge/), where a visitor books a call and the team gets a Telegram message at once, is the kind of event-driven task that serverless-style functions and integrations handle well. Many workflow automation jobs follow the same pattern.

## What are the limits of serverless?

The main limits are cold starts, maximum run times, statelessness and harder cost prediction at high volume. None are deal breakers for typical apps, but they matter for some designs.

- **Cold starts:** after idle time, the first request can take a little longer while the function starts. Usually minor, sometimes noticeable for APIs that must feel instant.
- **Time limits:** each run has a maximum duration (AWS Lambda, for example, caps at 15 minutes). Long video processing or large imports need a queue or a different service.
- **No memory between runs:** each run starts fresh, so data must live in a database or cache, not in the function.
- **Database connections:** many short-lived functions can overwhelm a traditional database with connections. Connection pooling or databases built for this pattern solve it.
- **Cost at scale:** cheap when traffic is low or spiky, but a constant high load can cost more than a fixed server.
- **Debugging:** problems are spread across many small runs, so good logging matters.

## How much does serverless cost?

You pay per request and per unit of run time and memory, and most providers include a free allowance each month. Low-traffic apps often stay within or close to free tiers; costs rise with traffic, memory size and long-running functions.

Cost drivers to ask about:

1. Number of requests per month.
2. How long each function runs and how much memory it is given.
3. Data transfer out, especially files and images.
4. Supporting services such as databases, queues and logging.
5. Paid APIs your functions call, such as AI models.

If you are comparing hosting options more broadly, my guide to [AWS vs Google Cloud vs Azure](/blog/aws-vs-google-cloud-vs-azure/) covers how the big clouds bill.

## Should your website or web app use serverless?

Use serverless if your traffic is uneven, your team does not want to manage servers, and your tasks are short. Choose an always-on server or container if you have constant heavy load, long-running processes or real-time connections that stay open for hours.

A quick decision guide:

- Brochure site with a contact form: static hosting plus a serverless function is ideal.
- Store, portal or dashboard: serverless or a managed platform usually works well.
- SaaS product: often a mix, serverless for APIs and webhooks, containers for heavy background work.
- Video processing, large data imports, game servers: usually containers or dedicated servers.

As traffic grows, the same principles in my guide on how to [scale a web app](/blog/scale-a-web-app/) apply whichever model you choose.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. When I plan web app development, I choose serverless where it reduces running effort and cost, and avoid it where its limits would fight the design.

## Key takeaways

- Serverless means the provider runs, patches and scales servers; you supply code.
- You usually pay only when code runs, which suits uneven small business traffic.
- It fits forms, webhooks, APIs, scheduled jobs and automation.
- Watch cold starts, time limits, database connections and cost at constant high load.
- Security of your code, secrets and data is still your responsibility.

If you are planning an app and want to know whether serverless fits it, [book a free call](/#book).
