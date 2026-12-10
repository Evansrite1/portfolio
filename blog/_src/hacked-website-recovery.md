title: Hacked Website Recovery: A Step by Step Plan
description: Hacked website recovery for business owners: signs of a hack, what to do first, how to clean or restore the site, remove Google warnings and prevent repeats.
date: 2026-12-10
category: Guides
keywords: hacked website recovery, my website has been hacked, what to do if your website is hacked, how to fix a hacked website, wordpress hacked, remove malware from website, google this site may be hacked, website security for small business, website for small business owners, website maintenance cost for small business, hire a wordpress developer, website developer for small business
faq: How do I know if my website has been hacked? || Common signs include spam pages or links you did not add, visitors being redirected to other sites, a browser or Google warning, unknown admin users, new files on the server, sudden traffic spikes, or a host notice about malware or spam sending.
faq: What should I do first if my website is hacked? || Stay calm, take a full copy of the site and logs for investigation, change every password linked to the site starting with email and hosting, and contact your host. Then clean or restore the site and close the hole the attacker used.
faq: Can I just restore a backup after a hack? || Often yes, if you have a clean backup from before the hack. But you must also fix the original weakness, such as an outdated plugin or stolen password, or the attacker will usually get back in the same way.
faq: How do I remove the Google hacked site warning? || Clean the site completely, then use the Security Issues report in Google Search Console to request a review. Google re-checks the site and removes the warning if it finds it clean, which can take from days to a few weeks.
---
To recover a hacked website, secure your accounts first, keep a copy for investigation, then clean the site or restore a clean backup, close the weakness the attacker used, and ask Google to review the site if it flagged it. The order matters: restoring without changing passwords or fixing the hole often leads to a second hack within days. Here is the plan I follow.

## What are the signs a website has been hacked?

Look for things you did not do. Hacks are often quiet, designed to use your site for spam without you noticing.

Common signs:

- Pages or links about pharmacy, gambling, loans or foreign-language products
- Visitors (especially from Google or on mobile) redirected to other sites
- "This site may be hacked" in Google results, or a red browser warning
- Unknown admin users or changed passwords
- New or modified files on the server you cannot explain
- Your host warning about malware or sending spam emails
- Sudden spikes in traffic or server usage
- Search Console showing pages you never created

## What should I do in the first hour?

Contain the damage and protect evidence. Do not start deleting files at random.

1. **Take a full copy** of the site files, database and server logs before changing anything. This helps find how they got in.
2. **Change passwords,** starting with your email account (it controls password resets), then hosting, domain registrar, website admin accounts, database and any FTP or SFTP accounts.
3. **Turn on two-factor authentication** on every account that offers it.
4. **Put the site in maintenance mode** if it is redirecting visitors or serving malware.
5. **Contact your host.** Many hosts have security teams, malware scanners and clean restore points.
6. **Check other sites on the same hosting account,** because infections often spread between them.

## Should I clean the site or restore a backup?

Restore if you have a known clean backup from before the hack and can accept losing changes made since. Clean if there is no clean backup or the backup is too old.

| Approach | When it fits | Watch out for |
|---|---|---|
| Restore a clean backup | Backup predates the infection; few recent changes | Backup may already contain hidden malware; recent orders or posts lost |
| Clean the existing site | No clean backup, or lots of recent data | Missing one backdoor means reinfection |
| Rebuild on fresh install, import content | Deep infection, old or messy site | More work, but cleanest result |

Whichever route you choose, also clean the database, not just files. Many hacks hide spam links and redirects in database content.

## How do I clean a hacked website?

On most small business sites, especially WordPress, the cleanup follows a similar path. If you are not technical, this is the point to bring in a developer or a specialist security service.

- **Replace core files** with fresh copies from the official source
- **Reinstall themes and plugins** from trusted sources, and delete any you do not need
- **Search for suspicious files,** such as PHP files in upload folders, recently modified files and obfuscated code
- **Check the database** for injected scripts, spam links and unknown admin users
- **Check server-level settings** like .htaccess files and scheduled tasks for hidden redirects
- **Scan with a reputable malware scanner,** then scan again after cleanup
- **Remove unknown users** and reset every remaining user's password

## How did they get in, and how do I close the hole?

Find the entry point, or you will be cleaning again soon. The usual causes are outdated plugins or themes, pirated premium plugins, weak or reused passwords, a compromised staff device, or an old, forgotten copy of the site on the same server.

Fix the cause:

- Update everything and remove abandoned plugins
- Delete old test sites, backup folders and unused accounts on the server
- Use unique passwords and two-factor authentication everywhere
- Move to better hosting if the host offered no isolation or protection
- Add a web application firewall

If your site runs WordPress, my [WordPress security](/blog/wordpress-security/) checklist covers the prevention side in detail.

## How do I remove Google warnings after a hack?

Use Google Search Console. Open the Security Issues report, confirm the problems are fixed, and request a review with a short description of what you cleaned and how you closed the hole. Also check the Pages report for spam URLs that were indexed, and make sure they now return a "not found" or "gone" status so Google drops them.

If you never set up Search Console, verify your site now. It is free and it is often where you will see the first sign of trouble.

## Do I need to tell customers?

If customer personal data may have been accessed, you may have legal duties to notify customers or authorities, depending on your country and the data involved. Get proper advice. If no personal data was involved, a short, honest note to customers who saw warnings is still good practice.

## How do I stop it happening again?

Build a simple safety net:

1. Automatic daily backups stored off the server, tested regularly. See [website backup strategy](/blog/website-backup-strategy/).
2. Updates applied weekly, with a staging copy for big ones.
3. Two-factor authentication on every important account.
4. A firewall at the host, CDN or plugin level. A service like Cloudflare can help; see [Cloudflare for small business](/blog/cloudflare-for-small-business/).
5. Uptime and malware monitoring with alerts.
6. A quarterly review of users, plugins and access.

I'm Evans Ademilua (Evans Large), a full stack developer, cybersecurity enthusiast and CEO of Large Technologies. Most hacked sites I see were not targeted personally; they were found by bots scanning for one known weakness. Closing those weaknesses is unglamorous, and it works.

## How long does recovery usually take?

For a small site with a clean backup, the technical work can take hours. A messy infection with no good backup can take days, and Google's review of a warning adds more time on top.

Plan your communication around that. Let key customers know you are working on it, keep phone and email active, and avoid promising a fixed time until the cause is understood.

## Key takeaways

- Secure email and hosting accounts first, then deal with the site.
- Keep a copy of the hacked site and logs before cleaning.
- Restore a clean backup or clean thoroughly, including the database.
- Find and fix the entry point, or expect a repeat.
- Request a Google review in Search Console once the site is clean.

If your site has been hacked, [book a free call](/#book) and I will help you plan the cleanup and the prevention.
