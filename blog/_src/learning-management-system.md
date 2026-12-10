title: Learning Management System: Build or Use a Platform?
description: How to choose a learning management system or online course platform, which features really matter, and when building a custom LMS beats using a platform.
date: 2026-12-10
category: Apps and systems
keywords: custom web application, build a web app, saas development, build saas, build saas without code, mvp development, client portal, admin panel development, api integration, api integration for payment, api integration for ai, ai chatbot
faq: What is a learning management system? || A learning management system (LMS) is software for delivering and tracking learning: lessons, videos, quizzes, assignments, progress and certificates. Schools, trainers, coaches and companies use one for paid courses or staff training.
faq: Should I use a course platform or build a custom LMS? || Start on a platform if you are selling standard courses and want to launch quickly. Build a custom LMS when your course structure is unusual, when you need deep integration with other systems, when you train many organisations, or when platform fees take a big share of your revenue.
faq: How much does it cost to build an LMS? || It depends on the features: how courses are structured, the types of quizzes and assignments, payments, certificates, user roles, integrations and mobile needs. A focused first version costs far less than a full platform, so start with what learners need most.
faq: Can an LMS include AI features? || Yes. Common ones are an AI tutor that answers questions using your own course material, automatic quiz generation from lessons, and feedback on written answers. They work best as helpers alongside your content, not as a replacement for it.
---
If you teach, train or coach, sooner or later you will want your material online: courses people can buy, training staff can complete, or lessons students can follow at their own pace. That is the job of a learning management system (LMS). The big decision is whether to use an existing online course platform or build your own. This guide helps you make that call and plan the features that matter.

## What an LMS does

Whatever the size, an LMS handles the same core jobs:

- **Courses and lessons:** video, text, audio, downloads, organised into modules
- **Enrolment:** who has access to which course, and for how long
- **Assessment:** quizzes, assignments, exams and grading
- **Progress tracking:** what each learner has finished and how they scored
- **Certificates** when a course is completed
- **Communication:** announcements, discussion, messages with instructors
- **Reports:** completion rates, scores, where learners drop off

Some LMS products focus on selling courses to the public. Others focus on training staff inside a company. Schools sit somewhere in between, and if that is you, my guide to [school management systems](/blog/school-management-system/) covers the admin side.

## Types of learning platforms

### Course selling platforms

Built for creators and coaches selling courses: sales pages, checkout, drip content, communities. Examples include Teachable, Thinkific, Kajabi and Podia. If you sell access to a library of content on a monthly plan, a [subscription website](/blog/subscription-website/) may be the better frame.

### Self hosted and open source LMS

Moodle and Canvas are widely used by schools and universities. WordPress plugins like LearnDash and Tutor LMS add courses to an existing site. These give more control but need someone to host, update and maintain them.

### Corporate training platforms

Built for staff onboarding and compliance training: assigning courses to teams, deadlines, manager reports and integration with HR systems.

## Features that matter (and ones that can wait)

### Must have

1. **A clean learner experience on a phone.** Many learners study on mobile, often on slow connections.
2. **Video that plays reliably,** without sharing raw files that anyone can download.
3. **Progress saved automatically** so learners pick up where they left off.
4. **Quizzes** with instant feedback.
5. **Simple enrolment and payment** if you sell courses.
6. **An admin area** to add courses, manage learners and see results.

### Useful next

- Certificates with your branding
- Drip content released over time
- Assignments with instructor feedback
- Cohorts with start dates and live sessions
- Discussion or community spaces
- Reminders for learners who have gone quiet

### Can wait

- Gamification beyond simple progress and badges
- Complex learning paths before you know how people use your courses
- Native mobile apps (a mobile friendly web app usually covers it at first)

## Engagement is the real challenge

Most online courses are never finished. The content is often fine; the problem is that watching videos alone is hard to stick with. What helps:

- **Short lessons** with one clear outcome each
- **Frequent quizzes** that feel like a game, not an exam
- **Live moments:** cohort calls, live quizzes, deadlines
- **Visible progress** so learners see how far they have come
- **Nudges** by email or WhatsApp when someone stops

Interactive pieces make a real difference. I built a live quiz app (Kahoot by Evans Large, up to 50 questions) that works as a quiz game for the classroom or a training session; you can try it in my [tools](/tools/). The same idea works inside a learning platform to bring a group together around the material.

## AI in a learning platform

AI features are now practical for course creators:

- **An AI tutor** that answers learner questions using only your course material. This is the same idea as building an AI chatbot with a custom knowledge base, explained in my guide to [RAG chatbots for company documents](/blog/rag-chatbot-company-documents/).
- **Quiz generation** from lesson content, reviewed by you before learners see it
- **Feedback on written answers,** as a first pass before an instructor reviews

API integration for AI is the plumbing that connects your LMS to a model provider; my [OpenAI API integration guide](/blog/openai-api-integration/) covers how that works. Keep humans in the loop for grading that matters.

## When to use a platform

Use an existing online course platform when:

- You are launching your first course and want to test demand
- Your course structure is standard: modules, lessons, quizzes
- You have no developer and want to start this month
- Platform fees are a small share of your revenue

You can also build saas without code for a very early version. That is a fine way to learn what learners actually use, as long as you can move your learners and content later.

## When to build a custom LMS

A custom web application for learning makes sense when:

- **Your format is unusual:** live cohorts with practical assessments, apprenticeships, multi stage certification
- **You train other organisations** and each needs its own space, branding and reports
- **Learning must connect** to other systems: HR, a CRM, a booking system, a [client portal](/blog/client-portal-guide/)
- **You need control over data,** for example where learner records are stored
- **Platform fees or per learner costs** have grown large
- **You plan to sell the platform itself** to other trainers or schools, which is [SaaS development](/blog/saas-development-guide/)

Start with a focused first version, an approach I explain in my guide to [MVP development](/blog/mvp-development/). Build the learner experience, one quiz type, payments and an admin panel. Add the rest when real learners show you what they need.

## What drives the cost of a custom LMS

How much it costs to build a web application for learning depends on:

- **Course structure:** simple modules versus branching paths and cohorts
- **Assessment types:** multiple choice is simple; assignments, peer review and proctoring add work
- **Video hosting and protection**
- **User roles:** learners, instructors, organisation admins, your own admins
- **Payments:** API integration for payment with Stripe, Paystack or Flutterwave, plus coupons and subscriptions
- **Certificates, reports and dashboards**
- **AI features**
- **Mobile:** a progressive web app is usually cheaper than separate native apps (see [PWA vs native app](/blog/pwa-vs-native-app/))

Admin panel development, the screens used to build courses and manage learners, is a large part of the build. My article on [app development cost](/blog/app-development-cost/) explains how estimates come together.

## Mistakes to avoid

- **Building the platform before the course.** Test your content with real learners first.
- **Hour long videos.** Break them into short, focused lessons.
- **No way to export** learner data and progress if you change platforms.
- **Ignoring slow connections** and older phones.
- **Weak video protection** for paid content, or so much protection that learners cannot watch.

If you want to put your teaching online and cannot decide between a platform and a custom build, [book a free call](/#book). We can look at your learners, your content and your budget and choose the simplest setup that works, with room to grow.
