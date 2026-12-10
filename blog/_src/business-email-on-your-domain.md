title: Business Email on Your Domain: A Plain Setup Guide
description: How to set up business email on your own domain: choosing a provider, MX, SPF, DKIM and DMARC in plain words, and stopping emails landing in spam.
date: 2026-12-10
category: Guides
keywords: business email on your domain, how to set up business email, professional email address for business, custom domain email, email with my domain name, mx records explained, spf dkim dmarc explained, why are my emails going to spam, custom website domain, set up a website for my business, website for small business owners, create a website for my business
faq: How do I get an email address with my business domain? || Sign up with an email provider such as Google Workspace, Microsoft 365, Zoho Mail or your web host, verify that you own the domain, then add the provider's MX and authentication records in your domain's DNS settings.
faq: What are SPF, DKIM and DMARC? || They are DNS records that prove your emails really come from your domain. SPF lists which servers may send for you, DKIM adds a digital signature to each email, and DMARC tells receiving servers what to do with emails that fail those checks.
faq: Why do my business emails go to spam? || The usual reasons are missing or broken SPF, DKIM or DMARC records, sending from a website form or tool that is not authorised for your domain, a new domain with no sending history, or content that looks like spam.
faq: Can I use Gmail with my own domain? || Yes. Google Workspace gives you the Gmail interface with your own domain address. Free Gmail accounts can also send as another address in some setups, but Workspace is more reliable and professional for a business.
---
To set up business email on your own domain, choose an email provider, verify your domain with them, and add their MX, SPF, DKIM and DMARC records in your domain's DNS settings. Once that is done, you send and receive as you@yourbusiness.com instead of a free address, and your emails are far less likely to land in spam. Here is the process in plain words.

## Why use an email address on your own domain?

Because it builds trust, keeps the address in the business's control, and helps your emails get delivered.

- **Trust:** customers are more likely to reply to name@yourbusiness.com than to a free address with numbers in it.
- **Control:** if a staff member leaves, the business keeps the mailbox and the address.
- **Deliverability:** a properly authenticated domain is treated better by Gmail, Outlook and others.
- **Consistency:** one domain across your website, email and invoices looks professional.

## Which email provider should I choose?

Most small businesses choose Google Workspace or Microsoft 365, with Zoho Mail and host-provided email as cheaper alternatives. Check current pricing, as plans change.

| Provider | Good for | Watch out for |
|---|---|---|
| Google Workspace | Teams who like Gmail, Google Drive and Meet | Per-user pricing |
| Microsoft 365 | Teams who use Outlook, Word and Excel daily | Per-user pricing, more admin settings |
| Zoho Mail | Budget-conscious teams | Smaller ecosystem |
| Email from your web host | Very small budgets | Often weaker spam filtering; email tied to hosting |

My comparison of [Google Workspace vs Microsoft 365](/blog/google-workspace-vs-microsoft-365/) goes into the two main options in detail.

A tip from experience: keep email separate from your website hosting where you can. If the hosting has a problem or you change web hosts, your email keeps working.

## What DNS records do I need for business email?

Four types matter most. You add them where your domain's DNS is managed, which might be your registrar, your host or a service like Cloudflare.

- **MX records** tell the world which servers receive email for your domain. Your provider gives you the exact values.
- **SPF record** (a TXT record) lists which services may send email as your domain. If you send from Google Workspace and a newsletter tool, both must be in it. You can only have one SPF record per domain.
- **DKIM record** holds a public key so receivers can check each email's digital signature. You generate it in your email provider's admin panel.
- **DMARC record** (a TXT record at _dmarc.yourdomain.com) tells receivers what to do with emails that fail SPF and DKIM, and where to send reports.

Since 2024, Google and Yahoo have required bulk senders to authenticate with SPF, DKIM and DMARC, and authenticated mail is treated better generally. Even small senders benefit from setting all three.

## How do I set up business email step by step?

1. **Find where your DNS is managed.** Log into your domain registrar and look at the nameservers to see who controls DNS.
2. **Sign up with your email provider** using your domain.
3. **Verify domain ownership,** usually by adding a TXT record they give you.
4. **Create user mailboxes** and any shared addresses, such as info@ or bookings@. Many providers let you add aliases or groups instead of paying for extra mailboxes.
5. **Add the MX records** exactly as given, and remove old MX records from previous providers.
6. **Add or update the SPF record,** including every service that sends email for you.
7. **Turn on DKIM** in your provider's admin panel and add the DKIM record.
8. **Add a DMARC record,** starting with a monitoring policy (p=none) and a reporting address, then tighten it over time.
9. **Send test emails** to Gmail and Outlook addresses and check they arrive in the inbox.
10. **Set up phones and computers** with the new accounts, and turn on two-factor authentication for every user.

## How do I move old emails to the new address?

Most providers offer migration tools that copy mail from your old account over IMAP. Plan the switch for a quiet day, because there can be a short window while DNS updates spread. Keep the old account open for a few weeks in case anything was missed.

## Why do my emails still go to spam?

Usually because one of your sending services is not authenticated. Common culprits:

- Your website contact form sends "from" your domain without being authorised in SPF
- A newsletter or invoicing tool sends as your domain without DKIM set up
- Two SPF records exist, which makes both invalid
- DMARC is set to reject before all senders were authorised

Fix by listing every tool that sends email as your domain and authorising each one. If you are moving a website, these records are easy to lose; my [migrate from Wix](/blog/migrate-from-wix/) guide shows how to protect them during a move.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. When I hand over a website, I check that contact form emails are authenticated, because a lead stuck in spam is a lost customer.

## What security settings should I turn on?

- Two-factor authentication for every user, enforced by the admin
- Separate admin account for managing the email system
- Removal of users promptly when staff leave
- Recovery email and phone on the admin account set to business-controlled details

## How should I set up addresses for a small team?

Use personal mailboxes for each person and shared group addresses for roles. This keeps conversations organised and survives staff changes.

A common pattern for a small business:

- **Personal mailboxes** such as ada@ and james@ for each staff member
- **Group addresses** such as info@, bookings@ and accounts@ that deliver to the right people
- **No shared passwords** for a single mailbox used by several people

When someone leaves, you remove their mailbox or convert it to a shared one, and the group addresses keep working without customers noticing anything. It also makes it obvious who handled which conversation.

## Key takeaways

- Business email on your domain builds trust and keeps control in the business.
- Google Workspace and Microsoft 365 are the most common choices.
- MX receives mail; SPF, DKIM and DMARC prove your mail is genuine.
- Authorise every tool that sends as your domain, including website forms.
- Keep email separate from web hosting where possible.

If you want your business email set up properly, or your emails keep landing in spam, [book a free call](/#book).
