# MAGIX BOX responsive website

## Customer inventory and starting issues

| Area | Pages and components | At 390px | At 768px |
| --- | --- | --- | --- |
| Shell | App, AppContent, Header, MobileMenu, Footer, PageEffects, Icons | Desktop actions compete with the logo and menu. Full-height overlays use the old viewport height. | The navigation collapses while actions still compete for space. |
| Home | HomePage, Hero, Collections, Products, Occasions, PromoBanner, GiftCurator, Benefits, Testimonials, Newsletter | The tall hero, stacked collections and large section padding delay browsing. | Large headings and card artwork leave little room for product information. |
| Shopping | CartPage, WishlistPage, ShoppingPage, CatalogPage, ProductDetailPage, ComparePage | Filters precede results. Thumbnails and purchase actions require scrolling. | The single-column catalog and detail rules waste available width. |
| Overlays | CheckoutModal, SearchOverlay, QuickViewModal, CountryToast | Fixed drawer sizes, small steppers and a long checkout separate totals from actions. | The modal layout switches abruptly at the tablet breakpoint. |
| Curator | GiftCurator on Home, /gift-finder and /ai-concierge | The inline composer can scroll out of reach. | Suggestion cards compete with generous padding. |
| Public | OffersPage, ContactPage on /contact and /stores | Branch contact actions need large touch targets. | The map and form need independent sizing. |
| Customer | AuthPage for login and registration, PasswordResetPage for forgot/reset, CustomerAccountPage, OrderReceiptPage | Form keyboards, long labels and receipt text require care. | Multi-column forms and tabs need room to wrap. |

Shared infrastructure includes main.jsx, StoreProvider, AuthProvider, RealtimeProvider, API client, endpoints, markets and storeData. The website uses the existing History API. No customer dashboard route renders the admin app. The separate admin frontend still needs its own authorization. There was no Three.js scene in the customer source. New shared UI includes AppShell and Offer.

## Repeatable checks

Run `npm run dev` inside customer with Django available via the configured Vite proxy. Use Chrome DevTools responsive mode with touch enabled. Repeat each row at 360, 390, 430, 768, 1024 and 1280 CSS pixels, then use a real phone in portrait and landscape. For LAN testing on a trusted network use `npm run dev -- --host 0.0.0.0` and open the printed network URL on the phone. Stop the server when done.

| Step | Actions and expected behavior |
| --- | --- |
| Shell | Scroll, open Search and Cart, check the count. Below 1024 open the menu, try scrolling the background, tap outside, then follow a link. Check account, currency and country. At 1024 and above check full navigation. Check footer links. |
| Home | Swipe the banners, categories and products on phones. Tap the CTA. At larger sizes verify grids, the hero and visible keyboard focus. Repeat with reduced motion enabled. |
| Shop | Throttle the network to see skeletons. Open Filter / Sort, change category and order, then Show results. At 768 and above use the sidebar. Check two, three and four columns at phone, tablet and desktop sizes. Load more and verify the first items remain. |
| Product | Open an in-stock item with multiple photos. Swipe and tap dots, then try desktop thumbnails. Change variant, set quantity, open all details and add to cart. Verify count and toast. Refresh the product URL. |
| Wishlist | Go to /wishlist from the header, add a saved product to the cart, refresh both pages, then remove the saved gift. Check availability and counts. |
| Cart and checkout | Go to /cart, move an item to the wishlist and verify that other variants remain. Increase and decrease quantity, including a one-unit stock limit. Open checkout. Confirm the total stays visible, enter address, phone, email and PIN and verify keyboards and scrolling. Stop before submitting a real order. |
| Curator | Run a guest guided session, then sign in with a test account for free text. Open and dismiss the keyboard and swipe recommendations. Check the latest reply and composer. |
| Public and customer | Check branch map, Call and Directions, offers, comparison, registration, password screens and signed-in addresses and receipts. Try long text and large fonts. |
| Admin | In the separate admin site open a populated orders or products table. Scroll the table sideways and confirm the page header remains in place. |

At each size check `document.documentElement.scrollWidth === document.documentElement.clientWidth`. Intentional horizontal scrolling belongs inside rails, thumbnails and table wrappers.

## Automation

Run `npm run test:shopping` inside customer for the cart and wishlist tests with local fixtures at eight widths. Run `npm test` and `npm run test:responsive` inside customer. The responsive smoke test builds the website, starts Vite preview on port 5572 and uses installed Edge with touch emulation. It requires the local API and at least 13 results including a purchasable item. It blocks remote HTTPS resources, media requests and the inventory event stream for layout testing. It does not validate image delivery, external map content, live inventory, device keyboards or signed-in workflows. It does not place orders. Run `npm run build` inside admin for its separate build.
