title: NDPR and the Nigeria Data Protection Act: A Guide
description: A practical guide to NDPR and the Nigeria Data Protection Act 2023: who it covers, the core duties, breach reporting within 72 hours and a compliance checklist.
date: 2026-12-10
category: Guides
keywords: ndpr nigeria data protection, nigeria data protection act 2023, ndpa, ndpc, ndpr compliance, data protection nigeria, web developer lagos nigeria, website for small business, payment integration nigeria, custom web application, client portal, protect customer data
faq: What is the difference between the NDPR and the Nigeria Data Protection Act? || The NDPR is the Nigeria Data Protection Regulation issued by NITDA in 2019. The Nigeria Data Protection Act 2023 is a law passed by the National Assembly that created the Nigeria Data Protection Commission and is now the main legal framework. The NDPR remains relevant where it does not conflict with the Act.
faq: Who does the Nigeria Data Protection Act apply to? || It applies to organisations that process personal data and are based or operating in Nigeria, and to organisations elsewhere that process the personal data of people in Nigeria. Small businesses with websites, apps or customer lists are generally covered.
faq: How quickly must a data breach be reported in Nigeria? || Under the Act, a breach likely to put people's rights and freedoms at risk must be reported to the Nigeria Data Protection Commission within 72 hours of becoming aware of it, and affected people must be told promptly where the risk to them is high.
faq: Do small businesses need to register with the NDPC? || Registration applies to data controllers and processors of major importance, a category defined by the Commission based on factors such as the volume and sensitivity of data processed. Check the NDPC's current guidance to see whether your business qualifies.
---
The Nigeria Data Protection Act 2023 (NDPA) is now Nigeria's main data protection law, building on the earlier Nigeria Data Protection Regulation (NDPR) of 2019, and it requires any business that handles personal data of people in Nigeria to collect it lawfully, use it only for clear purposes, keep it secure, respect people's rights and report serious breaches within 72 hours. If you have a website, app, customer list or staff records, it almost certainly applies to you.

This is practical guidance from a developer's point of view, not legal advice. Rules and guidance from the regulator continue to develop, so confirm the details with a qualified adviser and the Nigeria Data Protection Commission's current publications.

## What is the difference between the NDPR and the NDPA?

The NDPR was a regulation issued by the National Information Technology Development Agency (NITDA) in 2019. The NDPA is an Act of the National Assembly, signed in June 2023, which created an independent regulator, the Nigeria Data Protection Commission (NDPC). The Act is now the primary framework.

People still search for "NDPR compliance" and the regulation remains relevant where it does not conflict with the Act. In practice, build your compliance around the Act and the Commission's guidance.

## Who does the Nigeria Data Protection Act apply to?

It applies to organisations that process personal data and are based or operating in Nigeria, and to organisations outside Nigeria that process the personal data of people in Nigeria. "Processing" covers almost anything: collecting, storing, using, sharing or deleting.

That includes:

- A Lagos salon with an online booking form.
- A Nigerian online store taking orders and payments.
- A foreign SaaS company with users in Nigeria.
- A school or church keeping records of members or students.
- Any employer keeping staff files.

## What are the core principles of the Act?

Personal data must be processed lawfully, fairly and transparently; collected for specific purposes; limited to what is needed; kept accurate; kept no longer than necessary; and protected with appropriate security. The organisation must be able to show it follows these principles.

In plain terms:

1. **Be open** about what you collect and why (a clear privacy notice).
2. **Have a lawful basis** for each use.
3. **Collect only what you need.**
4. **Keep it accurate** and let people correct it.
5. **Delete it** when you no longer need it.
6. **Protect it** with suitable technical and organisational measures.
7. **Be accountable:** keep records that show what you do.

## What lawful bases does the Act recognise?

The Act lists lawful bases similar to GDPR: consent, performance of a contract, compliance with a legal obligation, protecting someone's vital interests, public interest or official authority, and legitimate interests. Each purpose you use data for should match one of these.

Consent must be freely given, specific, informed and unambiguous, and people must be able to withdraw it. Sensitive personal data, such as health, religious beliefs or biometrics, has stricter conditions. Churches, clinics and schools should pay particular attention here.

## What rights do people have under the Act?

Individuals have rights to be informed, to access their data, to have it corrected or deleted, to restrict or object to processing, to data portability, to withdraw consent, and not to be subject to certain purely automated decisions. Your systems should make these requests practical to fulfil.

| Right | What a business must be able to do |
|---|---|
| Access | Find and export everything you hold about one person |
| Rectification | Correct inaccurate details |
| Erasure | Delete a person's data where the law allows |
| Restriction and objection | Stop certain uses, such as marketing |
| Portability | Provide data in a common, machine-readable format |
| Withdraw consent | Stop processing based on consent, as easily as it was given |

For a developer, this is a design requirement. A custom web application or client portal should be able to find, export and delete one person's records without hours of manual digging.

## What must happen if there is a data breach?

If a breach is likely to put people's rights and freedoms at risk, the Act requires you to notify the NDPC within 72 hours of becoming aware of it, and to inform affected people promptly where the risk to them is high. Keep a record of all breaches, even minor ones.

A simple breach response sequence:

1. Contain it: lock accounts, revoke keys, take affected systems offline if needed.
2. Work out what data, how many people and what risk.
3. Decide, with advice, whether to notify the Commission and the people affected.
4. Notify within the deadline, with the facts you have, and update as you learn more.
5. Fix the cause and record what happened and what changed.

My guide on how to [protect customer data](/blog/protect-customer-data/) covers the prevention side.

## What are data controllers and processors of major importance?

They are organisations the Commission classes as handling personal data at a level of particular significance, based on factors such as volume and sensitivity. They must register with the NDPC and have extra duties, such as appointing a data protection officer and regular compliance audits.

Whether your business falls into this category depends on the Commission's current criteria, so check its published guidance rather than assuming either way.

## How do you transfer data outside Nigeria?

Transfers of personal data outside Nigeria are allowed where the destination offers adequate protection or another basis in the Act applies, such as appropriate safeguards or the person's consent. Many small businesses transfer data without realising it, simply by using foreign cloud hosting or email tools.

List where your hosting, database, backups, email and analytics are located. That list is the starting point for your adviser to confirm the transfers are covered and for your privacy notice to describe them.

## An NDPA compliance checklist for small businesses

- Map what personal data you hold, where, and why.
- Publish a clear privacy notice on your website and apps.
- Match each purpose to a lawful basis; record consents where you rely on them.
- Limit staff access to what each role needs, with individual logins and two-factor login.
- Set retention periods and delete on schedule.
- Make sure your systems can handle access, correction and deletion requests.
- Check contracts with suppliers who process data for you.
- Know where your data is stored and how transfers are covered.
- Prepare a breach response plan with the 72-hour deadline in mind.
- Check whether you are a controller or processor of major importance.

If you take payments online, my guide to [payment integration in Nigeria](/blog/payment-integration-nigeria/) covers keeping card data off your own servers, which reduces your risk considerably.

I'm Evans Ademilua (Evans Large), a full stack developer based in Lagos and CEO of Large Technologies. I design the systems I build so that access rules, data export and deletion are built in from the start, which makes compliance much easier to show.

## Key takeaways

- The Nigeria Data Protection Act 2023 is the main law; the NDPR remains relevant where consistent.
- It covers businesses in Nigeria and those elsewhere handling data of people in Nigeria.
- Have a lawful basis, collect less, protect it, and respect individual rights.
- Report serious breaches to the NDPC within 72 hours.
- This is practical guidance, not legal advice; confirm details with an adviser and the NDPC.

If you want your website or app reviewed for how it handles personal data, [book a free call](/#book).
