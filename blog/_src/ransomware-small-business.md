title: Ransomware Protection for Small Business: A Plain Guide
description: How ransomware reaches small businesses, the defences that matter most, why offline backups decide the outcome, and a plan for the first hours of an attack.
date: 2026-12-10
category: Guides
keywords: ransomware small business, ransomware protection, ransomware attack what to do, backups against ransomware, offline backup, small business cybersecurity, website for small business, custom web application
faq: What is ransomware? || Ransomware is malicious software that locks or encrypts a business's files and systems, then demands payment to restore access. Many groups also copy data first and threaten to publish it.
faq: How does ransomware get into a small business? || The most common routes are phishing emails, stolen or weak passwords on remote access tools, and unpatched software exposed to the internet. Closing those three routes prevents most incidents.
faq: Should a small business pay a ransomware demand? || Law enforcement agencies generally advise against paying, because payment does not guarantee your files come back or that stolen data is deleted, and it may be illegal in some cases. The real answer is to have backups that make paying unnecessary, and to get professional and legal advice during an incident.
faq: Will cloud storage protect me from ransomware? || Not automatically. Synced folders can sync the encrypted files too. Look for version history you can roll back, and keep at least one backup that ransomware cannot reach or change.
---
Ransomware is malicious software that encrypts a business's files so they cannot be opened, then demands money for the key, and often threatens to leak stolen data as well. Small businesses are hit because they usually have fewer defences and cannot afford long downtime, which makes them more likely to pay.

The defence is not exotic. It is closing the common ways in and, above all, having backups that ransomware cannot touch, so that an attack becomes a bad week instead of the end of the business.

## How does a ransomware attack happen?

Most attacks follow the same pattern: an attacker gets in through a phishing email, a stolen password or an unpatched system, spends time quietly spreading and finding backups, then encrypts everything at once, often at night or over a weekend.

That middle step is why basic hygiene matters so much. Attackers often look for and delete backups they can reach before they launch the encryption. A backup sitting on the same network, with the same admin password, is likely to be lost along with everything else.

## How does ransomware get into a small business?

The three most common doors are phishing messages, weak or reused passwords on remote access, and old software with known holes. Shutting those three doors is the core of ransomware protection.

| Entry route | Example | Main defence |
|---|---|---|
| Phishing | An "invoice" attachment that installs malware | Staff awareness, email filtering, limited admin rights |
| Stolen passwords | Leaked password reused on a remote desktop login | Unique passwords, two-factor login, no exposed remote desktop |
| Unpatched software | An old VPN, router or server with a known flaw | Automatic updates, replacing unsupported equipment |
| Supplier access | An IT provider's account is compromised | Separate accounts for suppliers, 2FA, review their access |
| Pirated or untrusted software | "Free" cracked software with malware bundled | Only install from official sources |

If you have not read it yet, my [phishing guide for small business](/blog/phishing-small-business/) covers the first route in detail.

## What is the best ransomware protection for a small business?

Offline or immutable backups, two-factor login on every remote and admin account, prompt updates, and staff who do not have admin rights on their everyday computers. Antivirus helps, but backups decide whether you recover.

Work through these defences in order:

1. **Backups ransomware cannot reach.** At least one copy that is offline, or stored with a provider that offers immutability (it cannot be changed or deleted for a set period, even by an admin).
2. **Two-factor login** on email, remote access, cloud consoles and backup accounts.
3. **No remote desktop open to the internet.** If staff need remote access, use a properly configured VPN or a managed remote tool with 2FA.
4. **Updates on everything,** including routers, firewalls and network storage boxes, not just laptops.
5. **Ordinary accounts for daily work.** Staff should not browse and read email as administrators.
6. **Endpoint protection** (modern antivirus) on every computer, kept active.
7. **Separate admin credentials for backups,** so stealing one admin password does not hand over the backups too.

## Why do backups matter so much against ransomware?

Because a clean, recent backup lets you restore without paying. Without one, you are choosing between paying criminals with no guarantee and rebuilding from scratch.

Three questions to ask about your backups today:

- If every computer and server on our network were encrypted right now, which backup copy would survive?
- How old would the restored data be: an hour, a day, a week?
- How long would it take to restore everything, and have we ever timed it?

If you are not sure of the answers, start with my guide to [data backup for small business](/blog/data-backup-small-business/), which explains the 3-2-1 rule and how to test a restore.

## What about your website and web apps?

Websites and cloud apps are usually less exposed to classic ransomware than office networks, but the database behind them can still be stolen or wiped, and the hosting account can be taken over. Protect them with 2FA on hosting, separate backups and least-privilege database access.

For a custom web application, ask your developer:

- Are database backups automatic, stored with a different provider or account, and kept for several weeks?
- Could someone with the app's own database password delete the backups? (They should not be able to.)
- Is the hosting and cloud account protected with 2FA, with only named people as owners?

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. On the systems I build, such as the [Sky Team Ife operations dashboard](/work/sky-team-ife/), access rules sit in the database itself, so a user only reaches the records they are allowed to. That limits how much damage one compromised account can do.

## What should you do in the first hours of a ransomware attack?

Isolate affected machines from the network without switching them off, call for professional help, preserve evidence, and do not rush to restore until you know how the attacker got in. Restoring onto a still-compromised network can lead to a second attack.

A first-hours checklist to print and keep offline:

1. **Disconnect** affected computers from Wi-Fi and cables. Leave them powered on if you can, as memory can hold useful evidence.
2. **Do not delete anything** and do not contact the attackers yourself.
3. **Call your IT provider or an incident response firm,** and your cyber insurer if you have a policy (many insurers have a hotline and approved responders).
4. **Report it** to your national cybercrime or police reporting service. Reporting also helps others.
5. **Check whether personal data was involved.** Many data protection laws require you to notify a regulator within a short window, often 72 hours.
6. **Check free decryptors.** The No More Ransom project, run by law enforcement and security companies, publishes free decryption tools for some ransomware families.
7. **Rebuild cleanly** once the entry point is found and closed, then restore from a backup taken before the attacker got in.
8. **Change all passwords** from clean devices and review who has admin access.

Keep a printed copy of this list and key phone numbers, because during an attack your files and email may be unavailable.

## Key takeaways

- Ransomware usually enters through phishing, reused passwords or unpatched systems.
- At least one backup must be offline or immutable, with separate credentials.
- Two-factor login on remote access, email and backup accounts closes the easiest doors.
- Plan the first hours now and keep the plan on paper.
- Paying does not guarantee recovery; good backups make paying unnecessary.

If you would like a review of how your website, app and backups would hold up in an attack, [book a free call](/#book).
