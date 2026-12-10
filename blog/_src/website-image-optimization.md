title: Website Image Optimization: Faster Pages, Same Quality
description: Website image optimization for business owners: the right formats, sizes and compression, lazy loading and alt text, so pages load fast and look sharp.
date: 2026-12-10
category: Websites
keywords: website design for photographers, website design for portfolio, website design for interior designers, website design for artists, ecommerce website for mobile, website redesign for seo, website design tips for small business, custom website design, website for small business owners, website design for food business
faq: What is the best image format for websites? || For photos, WebP or AVIF usually give the smallest files at good quality, with JPEG as a reliable fallback. For logos and icons, SVG is ideal. PNG suits graphics that need transparency and cannot be SVG.
faq: What size should images be for a website? || Size images to the largest size they will actually be displayed, not the size your camera produced. A full width hero image rarely needs to be more than about 2,000 pixels wide, and smaller images should be resized accordingly.
faq: Does image optimization help SEO? || Yes. Smaller images make pages load faster, which helps visitors and search performance. Descriptive file names and alt text also help search engines understand images and can bring visitors from image search.
faq: Will compressing images make them look worse? || Not if it is done carefully. Good compression removes data the eye barely notices. Check images at the size they appear on the page, and adjust quality until you cannot see a difference.
---
Website image optimization means resizing, compressing and serving images in modern formats so they load quickly without visibly losing quality. On most small business websites, images are the biggest reason pages are slow, and fixing them is one of the fastest wins for speed, mobile experience and SEO. You do not need to sacrifice beautiful photos; you just need to deliver them sensibly.

## Why do images slow down websites?

Images slow websites down because they are often uploaded straight from a camera or phone at many times the size needed, in formats that are larger than necessary. A single unoptimised photo can weigh more than the rest of the page combined.

A modern phone photo can easily be several megabytes and over 4,000 pixels wide. If it is shown in a box 800 pixels wide, the visitor downloads far more data than they ever see, which hurts most on mobile data and slower connections.

## Which image format should you use?

Use WebP or AVIF for photos, SVG for logos and icons, and PNG only for graphics that need transparency and cannot be vector. Keep JPEG as a fallback for older systems where needed.

| Format | Best for | Notes |
|---|---|---|
| WebP | Photos and most images | Widely supported, much smaller than JPEG at similar quality |
| AVIF | Photos where size matters most | Often even smaller than WebP; encoding is slower |
| JPEG | Photos, as a fallback | Universally supported, larger files |
| PNG | Screenshots, graphics with transparency | Can be very large for photos |
| SVG | Logos, icons, simple illustrations | Sharp at any size, tiny files |
| GIF | Rarely; very simple animations | A short video file is usually far smaller |

Many hosting platforms and image services can convert formats automatically, which saves you doing it by hand.

## How big should website images be?

Make each image roughly the size it will be displayed, allowing extra for high resolution screens. Then compress it. Serving several sizes and letting the browser choose the right one is even better.

Practical sizing guide:

- **Full width hero images:** about 1,600 to 2,400 pixels wide
- **Content images within text:** about 800 to 1,200 pixels wide
- **Thumbnails and cards:** about 400 to 600 pixels wide
- **Team headshots:** about 400 to 800 pixels wide

Developers use a technique called responsive images (the srcset attribute) so a phone downloads a small version and a large desktop screen downloads a bigger one. Ask your developer whether your site does this.

## How do you compress images without losing quality?

Compress images with a tool that lets you adjust quality and compare before and after, then choose the smallest file that still looks right at its display size. For most photos, a moderate quality setting is indistinguishable from the original.

A simple workflow:

1. Choose your best photos; fewer, stronger images beat many weak ones.
2. Crop to the shape you need.
3. Resize to the display size range above.
4. Export as WebP (or let your platform convert).
5. Adjust quality until you see a difference, then step back up slightly.
6. Name the file descriptively.
7. Upload and check it on a phone and a large screen.

## What is lazy loading and should you use it?

Lazy loading delays loading images until a visitor scrolls near them, so the top of the page appears faster. Use it for images lower down the page, but not for the main image at the top.

The image at the top of the page is often what Google measures as the main content loading (Largest Contentful Paint). If it is lazy loaded, it appears later, which can make the page feel slow. Load that one image immediately, and lazy load the rest.

Also set the width and height of every image in the code. This reserves space before the image arrives, so text does not jump around as the page loads. That jumping is measured as layout shift and is frustrating on phones.

My article on [website speed and SEO basics](/blog/website-speed-seo-basics/) explains these measurements, known as Core Web Vitals.

## How do alt text and file names help?

Alt text describes an image for people using screen readers and for search engines, and descriptive file names give an extra hint about what the image shows. Both are easy to add and often forgotten.

Good and weak examples:

- File name: "bridal-makeup-lagos-studio.webp" rather than "DSC_0042.webp"
- Alt text: "Bride with soft glam makeup and braided updo" rather than "makeup" or "image"
- Decorative images: empty alt text, so screen readers skip them

Do not stuff keywords into alt text. Describe what is in the picture in a natural sentence.

## What about image heavy websites like photographers and stores?

Image heavy sites need the same principles applied more strictly: multiple sizes per image, modern formats, lazy loading, and often an image service or CDN. Galleries should load small previews first and the full image only when opened.

Tips for portfolio and ecommerce sites:

- Use consistent aspect ratios so grids stay tidy
- Show thumbnails in galleries and load large images on click
- Keep product photos on clean backgrounds and similar lighting
- Consider watermark free previews at lower resolution if you worry about copying

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies, and on photo led concept sites such as those in [my work section](/work/), careful image handling is what lets a site look rich and still load quickly.

## How do you check if your images are optimised?

Run your page through Lighthouse in Chrome or PageSpeed Insights, and look for warnings such as "properly size images" or "serve images in next gen formats". Also check the size of your largest images directly.

Quick checks:

- Any image over about 300 KB deserves a second look
- Hero images ideally well under that after compression
- No images displayed far smaller than their actual size

## Key takeaways

- Images are usually the biggest cause of slow small business websites.
- Use WebP or AVIF for photos and SVG for logos and icons.
- Resize to display size, then compress and check by eye.
- Lazy load lower images, but load the top image immediately.
- Add width, height, descriptive file names and honest alt text.

If your pages feel heavy or your speed scores are poor, [book a free call](/#book) and we can find the images and other files slowing you down.
