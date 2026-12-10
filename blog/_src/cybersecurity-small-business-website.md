title: Cybersecurity for a Small Business Website and App
description: A plain guide to small business website security: safer logins, backups, updates, data protection and the common attacks to watch for, with a simple checklist.
date: 2026-12-10
category: Guides
keywords: website for small business, website maintenance cost for small business, hire a wordpress developer, online store for small business, client portal for small business, customer portal for small business, admin panel development, api integration for website, api integration for payment, web app development, custom web application, how to hire a web developer
faq: Is my small business website really a target? || Yes. Most attacks are automated, scanning thousands of sites for known weaknesses such as outdated plugins or weak passwords. Being small does not make you invisible; it often makes you easier.
faq: What is the single most useful security step? || Turn on two-factor authentication for every important account: email, domain, hosting, website admin and payment provider. It stops most attacks that rely on stolen passwords.
faq: How often should I back up my website? || As often as the data changes. A brochure site may only need a weekly backup, while an online store or client portal needs daily backups or more, stored somewhere separate from the site itself.
faq: Do I need a security expert, or can my developer handle it? || For most small business sites, a careful developer plus good habits on your side covers the essentials. If you handle payments, health data or other sensitive information at scale, get a professional security review as well.
---
Most small business owners only think about website security after something goes wrong: the site is defaced, customers get spam from your contact form, or you are locked out of your own admin panel. The good news is that most attacks on small sites are not clever. They are automated, and they succeed because of a few common gaps that are cheap to close.

I am a developer and a cybersecurity enthusiast, and I think about security on every site and app I build. This guide explains the common attacks in plain words, then gives you a checklist you can work through, whether your site is a simple brochure, an online store or a client portal.

## Why small business websites get attacked

Attackers rarely pick you personally. Automated tools scan the internet for sites with known weaknesses: an old plugin, a default admin address, a reused password. When they find one, they use it to send spam, host scam pages, steal customer data, redirect your visitors, or hold your data for ransom.

Your website for small business customers is also connected to things that matter more than the site: your email, your domain, your payment account and your customer list. Protecting those is the real goal.

## Common attacks, in plain words

### Phishing

Someone sends you or your staff a convincing email ("Your domain is expiring, log in here") and you type your password into a fake page. This is the most common way business accounts are taken over. The defence is two-factor authentication and a habit of going to sites directly rather than through email links.

### Password attacks

Attackers try leaked passwords from other breaches on your login page ("credential stuffing"), or guess common passwords at high speed. If you reuse a password anywhere, assume it will be tried on your site.

### Outdated software

Every plugin, theme and library can have security bugs. When a fix is released, attackers study it and target sites that have not updated. This is why sites built on WordPress with many plugins need regular updates, and why a WordPress developer worth hiring will keep the plugin list short.

### Injection attacks

If a website or app takes what a visitor types and passes it carelessly to the database, an attacker can type commands instead of normal text. SQL injection is the classic example. Cross-site scripting (XSS) is similar: an attacker gets their own script to run in other visitors' browsers. Both are prevented by careful coding, which is one reason to choose a developer who takes security seriously.

### Broken access control

This is when a logged-in user can see things they should not, such as another customer's invoice by changing a number in the address bar. It matters most in client portals, dashboards and any custom web application with user accounts. The OWASP Top 10, a widely used list of the most serious web application risks, has ranked broken access control at the top in recent editions.

### Spam and bots

Contact forms abused to send spam, fake sign-ups, and bots hammering your login page. Annoying, sometimes costly, and fixable with rate limits and good form protection.

### Denial of service

Flooding a site with traffic until it falls over. Small sites are less often targeted directly, but good hosting and a CDN with built-in protection help.

## The security checklist

### Accounts and logins

- Turn on two-factor authentication for email, domain registrar, hosting, website admin, payment provider and social accounts. Prefer an authenticator app or security key over SMS where offered.
- Use a password manager and a unique password for every account.
- Give each person their own login. No shared "admin" account.
- Give people only the access they need, and remove it the day they leave.
- Limit login attempts and lock out repeated failures.
- Make sure the domain and hosting are in the business's name, with recovery details you control.

### Updates

- Keep the platform, plugins, themes and libraries up to date.
- Remove plugins and themes you do not use. Deactivated is not enough; delete them.
- Check that someone is responsible for updates every month. This is a large part of what website maintenance cost for small business should cover; more in /blog/website-maintenance-cost/.

### Backups

- Back up files and the database automatically, as often as your data changes.
- Store backups somewhere separate from the website's server.
- Keep several versions, so you can go back to before a problem started.
- Test a restore at least once. A backup you have never restored is a hope, not a plan.

### Data protection

- Collect only the personal data you actually need. Data you do not hold cannot leak.
- Use HTTPS on every page.
- Never store card numbers yourself. Let a payment provider handle them through a proper API integration for payment, so card details never touch your server. More in /blog/stripe-integration-guide/.
- Encrypt sensitive data and keep secrets like API keys on the server, never in website code that visitors can download.
- Know which laws apply to you. GDPR covers people in the EU and UK, the Nigeria Data Protection Act covers data in Nigeria, and many other countries have their own rules. A privacy notice should honestly describe what you collect and why.

### Code and configuration (for your developer)

- Validate and clean every piece of user input. Use parameterised database queries.
- Check permissions on the server for every request, not just by hiding buttons in the interface.
- Use database-level rules where the platform supports them. For the Sky Team Ife operations dashboard, I used row-level security in Supabase, so each user can only reach the records they are allowed to (/work/sky-team-ife/).
- Add security headers and protection against cross-site request forgery.
- Rate-limit logins, forms and any API integration for website features.
- Log important events (logins, failed logins, admin changes) and keep the logs somewhere safe.

### Monitoring

- Set up uptime monitoring so you know within minutes if the site goes down.
- Turn on alerts for new admin users and failed login spikes.
- Check Google Search Console for security warnings.

## If you are building a portal, store or app

The more your site does, the more security matters. An online store for small business sales handles orders and addresses. A client portal for small business use holds private documents and messages. An admin panel can change everything.

For CareTRAC, a client portal where builders and homeowners share progress, photos and approvals (/work/caretrac/), the core design question was simple: who is allowed to see which project, and how do we make sure the server enforces that every time. That question should be asked early in any client portal, customer portal or web app development project. My guide to /blog/client-portal-guide/ covers portals in more detail.

## If something goes wrong

1. **Do not panic, and do not delete things.** Evidence helps.
2. **Change passwords** for the affected accounts, starting with email, and sign out all sessions.
3. **Contact your developer and host.** Many hosts can help isolate the problem.
4. **Restore from a clean backup** once the hole is found and fixed. Restoring without fixing just lets the attacker back in.
5. **Check what data was exposed** and whether you must tell customers or a regulator. Data protection laws often set deadlines for this.
6. **Write down what happened** and what you changed, so it does not happen again.

## Questions to ask a developer about security

When you are working out how to hire a web developer, add these to your list:

- How do you handle updates after launch?
- Where are backups stored, and have you tested a restore?
- How do you protect login pages and forms?
- How do you make sure users only see their own data?
- Where are API keys and passwords stored?
- Who owns and controls the domain, hosting and code?

A good developer will answer clearly and without jargon. One who says "it's secure, don't worry" without specifics has not thought about it.

Security is not a product you buy once; it is a set of habits. If you want a second opinion on your site or app, or you are planning something new and want it built carefully from day one, book a free call at /#book.
