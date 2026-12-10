title: Ecommerce Shipping Integration: Rates, Labels, Tracking
description: Ecommerce shipping integration explained: live rates at checkout, labels, tracking, local delivery zones, carrier and aggregator APIs, returns and cost drivers.
date: 2026-12-10
category: Apps and systems
keywords: ecommerce shipping integration, shipping api integration, api integration for logistics, api integration, api integration for website, api integration for shopify, api integration cost, ecommerce website development, ecommerce development cost, online store for small business, ecommerce developer, inventory management, custom ecommerce website cost
faq: What is a shipping integration? || A shipping integration connects your store to carriers or delivery services so it can show delivery prices at checkout, create shipping labels or delivery requests, and send tracking updates to customers automatically.
faq: Should I show live shipping rates or flat rates? || Flat rates or simple zones are easier for customers to understand and work for many small stores. Live rates are better when parcel sizes and destinations vary a lot, such as heavy items or international shipping.
faq: Can I integrate local delivery companies, not just big carriers? || Often yes, if the delivery company offers an API or connects through an aggregator. Where there is no API, a simple order export or automated message to the dispatcher can still save time.
faq: Who pays for failed deliveries and returns? || That is a business decision, but it must be in your delivery and returns policy. Many stores cover returns for faulty items and charge for change-of-mind returns. Your shipping setup should track these costs so you can price them in.
---
Ecommerce shipping integration connects your online store to carriers and delivery services so the store can calculate delivery prices at checkout, create labels or delivery bookings, and send tracking updates without anyone copying addresses by hand. For a small store, it turns shipping from an hour of daily admin into a few clicks.

I'm Evans Ademilua (Evans Large), a full stack developer and CEO of Large Technologies. I build store systems and integrations, and shipping is the part owners most often still do manually long after everything else is automated.

## What does a shipping integration actually do?

A shipping integration does four jobs: works out delivery cost at checkout, sends the order to the carrier, produces a label or pickup request, and passes tracking information back to the customer and your order system.

Without it, a typical day looks like: copy each address into the courier's website, pay, print labels, then paste tracking numbers into emails or WhatsApp. With it, staff pick and pack while the system handles the rest.

## How should I charge for shipping?

Choose the simplest pricing that still covers your costs. Many small stores do well with flat rates by zone, plus free delivery above an order value. Live carrier rates suit stores with varied parcel sizes or international buyers.

| Approach | How it works | Best for | Downside |
|---|---|---|---|
| Free shipping | Built into product price | Light, similar items | Higher product prices |
| Flat rate | One price per order | Small, uniform products | Loses money on heavy orders |
| Zone rates | Price by area or city | Local and national delivery | Needs maintaining |
| Weight based | Price by total weight | Varied products | Needs accurate weights |
| Live carrier rates | Carrier API quotes at checkout | International, heavy, bulky | More setup, needs dimensions |
| Free above a threshold | Free over a set cart value | Raising order size | Margin on small orders |

Whatever you pick, show it before checkout. Surprise delivery costs are a leading cause of abandoned carts, which I cover in the [checkout optimization guide](/blog/ecommerce-checkout-optimization/).

## Which carriers and services can I connect to?

You can connect directly to large carriers such as UPS, FedEx and DHL through their APIs, or use a shipping aggregator such as Shippo, EasyPost or ShipStation that connects many carriers through one integration. Shopify and WooCommerce also have shipping apps and plugins.

In Nigeria and other African markets, local logistics companies and delivery aggregators increasingly offer APIs for booking pickups and tracking. Check what your preferred delivery partner supports. If they have no API, an automated order sheet or message to their dispatcher still saves time.

For local same-day delivery by riders, the integration may be a simple dispatch request with the address, phone number and a pickup time.

## How does a shipping integration work step by step?

1. **Products get weights and sizes.** Live rates and labels need them.
2. **Checkout requests rates.** The store sends the address and parcel details to the carrier or aggregator and shows options.
3. **The customer picks a delivery option** and pays.
4. **The order triggers a shipment.** The system books the shipment and gets a label or delivery reference.
5. **Staff print the label** and pack the order.
6. **Tracking flows back.** Carrier webhooks or regular checks update the order status.
7. **The customer gets updates** by email, SMS or WhatsApp.
8. **Exceptions alert your team**, such as failed delivery or address problems.

## How do I handle international shipping?

International shipping adds customs forms, duties and taxes, restricted items and longer delivery times. Integrations can generate customs paperwork and, with some services, collect duties at checkout so the customer is not surprised by fees at the door.

Be clear on your product pages who pays duties. Buyers who get an unexpected customs bill often refuse the parcel, and you pay for the return.

## How do returns fit into shipping integration?

Returns should be part of the same system: a returns form, a return label or drop-off instructions, tracking of the return parcel, and an automatic refund or exchange once it arrives. Handling returns by email alone becomes messy quickly.

Track returns reasons. If many returns are for "wrong size", the fix is a better size guide, not a better returns process.

## How does shipping connect to stock?

Shipping should update stock when an order is packed, and returns should add stock back when inspected. If you sell on several channels, a central stock system prevents overselling. My guide to [inventory management systems](/blog/inventory-management-system/) explains that part.

## What does a shipping integration cost?

Cost depends on your platform, the number of carriers, whether you need live rates or simple zones, international paperwork, and how returns work. Platform apps are cheapest to start. Custom integrations cost more but fit unusual delivery rules or local carriers.

Running costs include carrier charges, aggregator fees or subscriptions, and label printing. Factor them into your pricing.

## Common shipping integration mistakes

- Missing product weights, so rates are wrong
- Offering too many delivery options and confusing buyers
- Not testing addresses from every zone you serve
- No alert when a delivery fails
- Tracking links that go to a carrier site in the wrong language
- Forgetting that holidays change carrier delivery times

## What do I need ready before integrating shipping?

Have accurate weights and package sizes for every product, a list of the zones or countries you deliver to, your chosen carriers or couriers with business accounts, and a written delivery and returns policy. Without these, the integration has nothing reliable to work from.

Also decide who packs orders, when pickups happen each day, and who handles failed deliveries. The software automates the process you choose; it cannot decide it for you.

## Key takeaways

- Shipping integration automates rates, labels and tracking.
- Use simple flat or zone rates unless parcels vary a lot.
- Aggregators connect many carriers through one integration.
- Local couriers can often be connected even without big carrier APIs.
- Build returns and stock updates into the same flow.

If you are still copying addresses into courier websites every day, [book a free call](/#book). I will look at how you ship and suggest the simplest integration that saves your team the most time.
