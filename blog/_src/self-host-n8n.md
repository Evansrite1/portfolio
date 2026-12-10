title: How to Self-Host n8n Safely: A Business Owner's Guide
description: How to self-host n8n: when it makes sense, server and database choices, Docker setup, HTTPS, the encryption key, backups, updates and the real running costs.
date: 2026-12-10
category: AI and automation
keywords: n8n developer, n8n developer agent, build saas with n8n, workflow automation, workflow automation platforms, workflow automation software, workflow automation cost, workflow automation specialist, process automation for small business, ai workflow automation for small business, ai automation setup for small businesses, business process automation, api integration, ai automation tools for small businesses
faq: Is self-hosted n8n free? || The community edition can be self-hosted without a licence fee for many uses, under n8n's Sustainable Use License. You still pay for the server, and for someone's time to maintain it. Check the licence if you plan to offer n8n as part of a product.
faq: What server do I need to self-host n8n? || A small cloud server with a couple of CPU cores and a few gigabytes of memory runs many small business workloads. Heavy workflows, large files or AI steps need more. Start modest and watch resource use.
faq: Should I use SQLite or PostgreSQL with n8n? || SQLite is the default and fine for testing. For production, PostgreSQL is the safer choice: it handles more data, supports scaling and is easier to back up properly.
faq: What happens if I lose the n8n encryption key? || n8n encrypts saved credentials with that key. If you lose it, n8n cannot decrypt your credentials and you must reconnect every app. Back the key up somewhere safe and separate from the server.
---
To self-host n8n, you run n8n on a server you control, usually with Docker, a PostgreSQL database and a reverse proxy that provides HTTPS, then take responsibility for backups, updates and security yourself. It can cut costs at high volume and keep data on your own infrastructure, but it turns automation into something you also have to operate.

If you are new to n8n itself, start with /blog/n8n-guide-for-beginners/ and come back once you have a few workflows worth running.

## Should I self-host n8n or use n8n cloud?

Self-host when volume, data control or customisation justify the work of running a server. Use n8n cloud when you would rather pay for someone else to handle hosting, updates and uptime.

| Factor | n8n cloud | Self-hosted n8n |
|---|---|---|
| Setup time | Minutes | Hours to a day, done properly |
| Running cost | Monthly plan based on usage | Server cost plus maintenance time |
| Data location | n8n's infrastructure | Your server, your region |
| Updates | Handled for you | Your job |
| Backups | Handled for you | Your job |
| Custom nodes and settings | Some limits | Full control |
| Scaling | Plan upgrade | Queue mode and more servers |

Check current n8n cloud pricing and the licence terms before deciding. For many small businesses, cloud is the better choice until volume grows.

## What do I need before self-hosting n8n?

You need a server, a domain or subdomain, Docker, a database and a way to provide HTTPS. You also need someone who will look after it.

- **A server:** a virtual private server from any major cloud or hosting provider, in a region that suits your data rules.
- **A subdomain:** for example automations.yourcompany.com, pointed at the server.
- **Docker and Docker Compose:** the standard way to run n8n and its database together.
- **PostgreSQL:** recommended for production instead of the default SQLite.
- **A reverse proxy:** Caddy, Nginx or Traefik, to handle HTTPS certificates and forward traffic to n8n.
- **An owner:** a named person or provider responsible for updates, backups and monitoring.

## How do I self-host n8n step by step?

Here is the outline of a solid production setup. Each step matters; skipping the encryption key or backups is how self-hosting goes wrong.

1. **Create the server** with a current Linux distribution and apply security updates.
2. **Lock down access.** SSH keys only, no password logins, a firewall allowing only web traffic and SSH.
3. **Install Docker and Docker Compose.**
4. **Point your subdomain** at the server's IP address.
5. **Write a Docker Compose file** with three services: n8n, PostgreSQL and your reverse proxy.
6. **Set key environment variables:** the database connection, your time zone, the public URL n8n should use for webhooks, and N8N_ENCRYPTION_KEY set to a long random value you have saved somewhere safe.
7. **Start the stack** and confirm the proxy has issued an HTTPS certificate.
8. **Create the owner account** and turn on two-factor authentication if available.
9. **Configure execution data pruning** so old run data does not fill the disk.
10. **Set up backups** of the database and the encryption key, and test a restore.
11. **Add monitoring:** an uptime check on the n8n address and an alert if the server runs low on disk or memory.

Follow n8n's official documentation for the exact current variable names and Compose examples, since details change between versions.

## Why does the encryption key matter so much?

n8n encrypts every saved credential (API keys, tokens, passwords) with the encryption key. Lose the key and your credentials cannot be decrypted; leak it along with a database copy and someone could read them.

Rules:

- Set it yourself rather than relying on an auto-generated one hidden inside a container volume.
- Store a copy in a password manager or secrets vault, separate from the server.
- Never commit it to a code repository or paste it in chat.

## How do I back up and update self-hosted n8n?

Back up the database and encryption key daily, keep copies off the server, and update n8n regularly after reading the release notes. Updates bring security fixes, so do not leave them for months.

**Backups:**

- Automated daily database dumps sent to separate storage.
- Export workflows to a private code repository as a second copy.
- A test restore on a spare server at least once, so you know backups work.

**Updates:**

- Pin a specific n8n version rather than always pulling "latest".
- Read the release notes for breaking changes before upgrading.
- Back up first, update, then run a few key workflows to confirm they still work.

## How do I scale self-hosted n8n?

Scale by moving to queue mode, where a main instance receives triggers and separate worker processes run the workflows, coordinated through Redis. This spreads load and stops one heavy workflow from blocking others.

Before scaling, check simpler fixes:

- Prune execution data.
- Split giant workflows into smaller ones.
- Avoid loading huge files into memory; process in batches.
- Move very heavy jobs, such as video processing, to dedicated services.

## How do I keep self-hosted n8n secure?

Keep it secure by limiting who can reach it, protecting credentials, securing webhooks and patching promptly. An automation server holds keys to many of your systems, which makes it a valuable target.

- HTTPS only, with a firewall closing every port except web and SSH.
- Strong owner password and two-factor authentication.
- Separate user accounts for each team member, with appropriate roles.
- Authentication on webhooks that trigger sensitive actions.
- Regular updates for n8n, the operating system and Docker images.
- Logs kept long enough to investigate problems.

I cover the wider topic in /blog/automation-security/.

## What does self-hosting n8n really cost?

The real cost is the server plus the time to run it. A small server is inexpensive; the larger cost is the hours spent on setup, updates, backups and fixing problems, whether that is your time or a provider's.

Self-hosting pays off when your cloud usage would be high, when data must stay on your own infrastructure, or when you need custom nodes and settings. For light use, n8n cloud is often cheaper once you count time honestly.

## Key takeaways

- Self-host when volume, data control or customisation justify running a server.
- Use Docker, PostgreSQL and a reverse proxy with HTTPS for production.
- Set and safely store the encryption key; losing it means reconnecting every app.
- Automate backups, test restores and update regularly after reading release notes.
- Scale with queue mode only after pruning data and simplifying workflows.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and n8n automation is part of my client work on Upwork. If you want a self-hosted n8n set up securely, or a second opinion on an existing server, book a free call at /#book.
