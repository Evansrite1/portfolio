title: Arabic RTL Website: How to Build It Properly
description: How to build an Arabic RTL website that feels native: mirrored layouts, Arabic fonts, mixed text, numbers, forms, SEO and real testing for Gulf customers.
date: 2026-12-10
category: Websites
keywords: website design dubai, web design dubai, website design kuwait, web design kuwait, website developer in kuwait, web developer kuwait, custom website design dubai, responsive website design dubai, website design services dubai, website developer dubai
faq: What does RTL mean on a website? || RTL means right to left. In an RTL website, text, layout, navigation and reading order run from the right side of the screen to the left, as they do in Arabic, Hebrew, Persian and Urdu.
faq: Can I just translate my English website into Arabic? || Translation is only part of it. An Arabic version also needs a mirrored layout, suitable Arabic fonts, adjusted spacing, correct handling of numbers and mixed text, and Arabic keyword research for SEO.
faq: Which fonts are good for Arabic websites? || Choose fonts designed for Arabic screen reading, such as Noto Sans Arabic, IBM Plex Sans Arabic, Cairo or Tajawal, which are freely available. Test them at small sizes on phones, since Arabic letterforms need enough size and line height to stay clear.
faq: Should Arabic and English be on separate pages? || Yes. Give each language its own URL, such as /ar/ and /en/, with a clear switcher between matching pages and hreflang code so search engines show the right version.
---
An Arabic RTL website is one where the whole layout reads from right to left, not just the text: navigation, alignment, icons, forms and reading order are all mirrored so the site feels native to Arabic readers. Building it properly takes planning from the start, because simply translating an English site and right aligning the paragraphs produces something that looks broken to the people you most want to reach. This guide covers what changes, what stays the same, and how to test it.

## What is an RTL website?

An RTL website presents content from right to left, matching how Arabic, Hebrew, Persian and Urdu are read. In code, this is set with the page direction (dir="rtl") and language (lang="ar"), and the design mirrors around that.

For businesses in the UAE, Kuwait, Saudi Arabia, Qatar and across the region, a good Arabic version is often expected, especially for government, family and local customers. Many Gulf sites offer both English and Arabic, and visitors switch between them.

## What changes in an Arabic RTL layout?

Almost every horizontal decision flips: the logo usually moves to the right, menus read right to left, text aligns right, sidebars swap sides, and directional icons point the other way. Vertical layout stays the same.

| Element | In RTL | Notes |
|---|---|---|
| Text alignment | Right aligned | Set by direction, not by forcing alignment on each element |
| Logo and menu | Logo on the right, menu flows leftwards | Mirror the whole header |
| Arrows and chevrons | Point the opposite way | "Next" points left in RTL |
| Progress bars and sliders | Fill from right to left | Includes step indicators in forms |
| Icons with direction | Mirrored (back, forward, reply) | Do not mirror logos, clocks or media play buttons |
| Images | Usually unchanged | Consider flipping layouts so faces look into the content |
| Numbers | Still read left to right | Phone numbers and prices must not reverse |
| Code, URLs, emails | Left to right | Keep them in LTR containers |

Developers handle this best with CSS logical properties (for example "start" and "end" instead of "left" and "right"), so one stylesheet works for both directions.

## How should Arabic typography be handled?

Use a font designed for Arabic, set it slightly larger with more line height than your English text, and never add letter spacing, because Arabic letters join and spacing breaks them. Bold weights should be tested for clarity at small sizes.

Typography tips:

- Choose an Arabic font that pairs visually with your English font, so the brand feels consistent across languages.
- Increase body size slightly compared with English, and allow generous line height.
- Avoid italic styles; they are not a natural part of most Arabic typography.
- Avoid all caps styling patterns from English designs, which have no Arabic equivalent.
- Check that headings do not wrap awkwardly, since Arabic words can be longer or shorter than English.

## How do you handle mixed Arabic and English text?

Mark English words, brand names, numbers, emails and URLs inside Arabic text so they display in the correct order. Browsers handle much of this automatically, but punctuation and brackets around mixed text often end up in the wrong place without care.

Common mixed text cases:

- A brand name in English inside an Arabic sentence
- Product codes and model numbers
- Prices with currency, such as "250 د.إ" or "KWD 25"
- Phone numbers with country codes
- Addresses that mix languages

Ask your developer to test these with real content, not placeholder text. Problems usually appear only with your actual product names and numbers.

## Should you use Western or Eastern Arabic numerals?

Both are used in the Gulf. Western digits (1, 2, 3) are common on business and ecommerce websites, while Eastern Arabic digits (١، ٢، ٣) appear in some traditional and government contexts. Choose one per site and use it consistently.

Whichever you choose, keep phone numbers, prices and dates consistent with what your customers type and see on receipts, and make sure forms accept both forms of digit when people enter numbers.

## What about forms and ecommerce in RTL?

Forms need right aligned labels, mirrored field layouts, correct input direction for each field type, and Arabic error messages. Email, phone and card fields should stay left to right even on Arabic pages.

Checklist for RTL forms and checkout:

1. Labels and help text in Arabic, aligned right.
2. Email, URL and phone fields set to left to right input.
3. Error messages translated and positioned correctly.
4. Step indicators flowing right to left.
5. Confirmation emails and SMS also in Arabic.
6. Payment provider pages tested in Arabic where offered.

## How do you do SEO for an Arabic website?

Do separate Arabic keyword research, write Arabic titles and descriptions, give the Arabic version its own URLs, and use hreflang to connect it to the English version. Arabic searchers use their own phrases, not translations of English keywords.

Also consider dialect. Many searches in the Gulf mix Modern Standard Arabic and Gulf dialect terms, and some customers search in English or in Arabic written with Latin letters. Look at what your customers actually type. My guide to a [multilingual website](/blog/multilingual-website/) covers URL structure and hreflang in more detail.

## How do you test an RTL website?

Test every page in Arabic on real phones and desktops, with real content, and ask native readers to use it. Mirroring bugs are easy to miss if the tester does not read Arabic.

Test steps:

1. Switch language from every main page and check you land on the matching page.
2. Read headers, menus and footers right to left for correct order.
3. Check arrows, sliders, carousels and progress bars.
4. Submit every form with Arabic and mixed input.
5. Check prices, phone numbers and dates.
6. Test on iPhone and Android, held upright and turned sideways.
7. Ask two native Arabic speakers to complete a real task.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and I work with businesses in Dubai, the wider UAE and Kuwait. My guide for [web developers in Dubai, UAE and Kuwait](/blog/web-developer-dubai-uae-kuwait/) covers what to ask when hiring for this market.

## Key takeaways

- RTL means mirroring the whole layout, not just right aligning text.
- Use proper Arabic fonts, larger sizes and no letter spacing.
- Keep numbers, emails, URLs and codes reading left to right.
- Research Arabic keywords separately and connect versions with hreflang.
- Test with native readers on real devices before launch.

If you need an Arabic and English website that feels natural in both languages, [book a free call](/#book) and we can plan it from the start.
