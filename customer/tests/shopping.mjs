import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1", port: 5586, strictPort: true } });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge" });
const page = await browser.newPage({ hasTouch: true, reducedMotion: "reduce" });
page.setDefaultTimeout(8000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
const gifts = ["hamper", "necklace", "wallet", "watch"].map((name, index) => ({
  id: index + 1, name: name + " with a very long product title for special occasions",
  slug: name, image: "/images/products/" + name + ".webp",
  price: 300, discount_price: 250, available_stock: index === 3 ? 0 : 4,
  variants: index ? [] : [{ id: 101, stock: 4, color_name: "Rose gold" }]
}));

// Local fixtures keep tests independent of inventory, customer accounts and rate limits.
await page.route("https://**/*", route => route.fulfill({contentType:"text/css",body:""}));
await page.route("**/api/**", async route => {
  const request = route.request();
  const path = new URL(request.url()).pathname;
  let json = {};
  if (path.endsWith("/products/")) json = { results: gifts, count: gifts.length, total_pages: 1 };
  if (path.endsWith("/products/hamper/")) json = gifts[0];
  if (path.endsWith("/categories/")) json = [];
  if (path.endsWith("/validate-coupon/")) json = { valid: true };
  if (path.endsWith("/calculate/")) {
    const {items, promo_code} = request.postDataJSON();
    const subtotal = items.reduce((sum, item) => sum + item.quantity * 250, 0);
    const discount = promo_code === "SAVE" ? 50 : 0;
    json = {catalogue_subtotal: subtotal, shipping_fee: 20, total_discount: discount,
      final_payable: subtotal + 20 - discount};
  }
  if (path.endsWith("/stream/")) return route.fulfill({contentType:"text/event-stream", body:": ok\n\n"});
  await route.fulfill({json});
});
const find = selector => page.locator(selector);
const tap = selector => find(selector).first().tap();
const text = async (selector, expected) => {
  await page.waitForFunction(([s,t]) => document.querySelector(s)?.textContent.includes(t), [selector,expected]);
};
async function sizes(name) {
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1600]) {
    await page.setViewportSize({width,height:850});
    await page.waitForTimeout(90);
    const results = await page.evaluate(() => {
      const columns = selector => {
        const el = document.querySelector(selector);
        return el && getComputedStyle(el).gridTemplateColumns.split(" ").length;
      };
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        cart: columns(".bag-layout"), saved: columns(".saved-grid"),
        clipped: [...document.querySelectorAll(".shopping-page button,.line-controls,.bag-summary,.saved-info,.header .container")]
          .filter(el=>el.clientWidth && el.scrollWidth > el.clientWidth + 1).map(el=>el.className)
      };
    });
    assert.equal(results.overflow,0,name+" overflow "+width);
    assert.deepEqual(results.clipped,[],name+" clipped "+width);
    if (results.saved) assert.equal(results.saved,width<350?1:width<720?2:width<1100?3:4);
    if (results.cart) assert.equal(results.cart,width<960?1:2);
  }
  await page.setViewportSize({width:390,height:850});
  console.log(name,"passed at all eight widths");
}

try {
  await page.goto("http://127.0.0.1:5586/cart");
  await text(".empty-collection","Your Cart is Waiting!");
  await sizes("Empty cart");
  await tap(".saved-icon");
  await text(".empty-collection","Your Wishlist is Empty");
  await sizes("Empty wishlist");
  await tap(".empty-collection a");
  await page.waitForURL("**/collections");
  await find(".product-card").nth(3).waitFor();
  for(const button of await find(".product-card .wishlist-btn").all()) await button.tap();
  await text(".saved-icon","Wishlist (4)");
  await tap(".saved-icon");
  await page.waitForURL("**/wishlist");
  await page.reload();
  await text(".shopping-title","4 saved products");
  await sizes("Saved gifts");
  assert(await find(".saved-gift .shop-primary").last().isDisabled());
  await tap(".saved-gift .shop-primary");
  await tap(".saved-gift .shop-primary");
  await text(".cart-icon","Bag (2)");
  await tap(".cart-icon");
  await page.waitForURL("**/cart");
  await page.reload();
  await text(".line-info","Rose gold");
  assert.equal(await find(".bag-line").count(),1);
  await text(".bag-total","520");
  await sizes("Populated cart");
  await tap('[aria-label="Increase quantity"]');
  await text(".line-amount","750");
  await text(".bag-total","770");
  await tap('[aria-label="Decrease quantity"]');
  await text(".bag-total","520");
  await find(".bag-summary input").fill("SAVE");
  await tap(".bag-summary form button");
  await text(".bag-total","470");
  const bot = find(".gift-launcher");
  async function checkClearance(selector) {
    await page.waitForTimeout(150);
    const button = await bot.boundingBox();
    const action = await find(selector).boundingBox();
    assert.ok(button && action && button.y + button.height <= action.y,
      JSON.stringify({selector,button,action}));
  }
  await find(".checkout-link").evaluate(el=>el.scrollIntoView({block:"end",behavior:"instant"}));
  await checkClearance(".checkout-link");
  await tap(".checkout-link");
  await find(".checkout-modal.active").waitFor();
  assert.equal(await find('#checkoutForm input[value="SAVE"]').count(),1);
  await checkClearance(".pay");
  await bot.tap();
  await find("#gift-panel[open]").waitFor();
  await page.keyboard.press("Escape");
  await find("#gift-panel").waitFor({state:"hidden"});
  assert.ok(await find(".checkout-modal.active").isVisible());
  await tap(".checkout-close");
  await tap(".saved-icon");
  await tap(".unsave");
  await text(".saved-icon","Wishlist (3)");
  await tap(".cart-icon");
  await tap(".line-tools button");
  await text(".empty-collection","Your Cart is Waiting!");
  await text(".saved-icon","Wishlist (4)");
  await tap(".saved-icon");
  await find(".saved-gift .shop-primary").last().tap();
  await tap(".cart-icon");
  await tap(".line-tools button:last-child");
  await text(".cart-icon","Bag (0)");
  await tap(".saved-icon");
  for (let i=0;i<4;i++) await tap(".unsave");
  await page.reload();
  await text(".empty-collection","Your Wishlist is Empty");
  // Simulate a returning guest with two finishes of the same gift.
  await page.evaluate(() => {
    const gift = {id: 1, slug: "hamper", image: "/images/products/hamper.webp",
      title: "Gift set", quantity: 1, price: 250, stockLimit: 4};
    localStorage.setItem("magix-cart", JSON.stringify([
      {...gift, variant_id: 101, color_name: "Rose gold"},
      {...gift, variant_id: 102, color_name: "Silver"}
    ]));
  });
  await page.goto("http://127.0.0.1:5586/cart");
  await text(".shopping-title", "2 items");
  await tap(".line-tools button:last-child");
  await text(".shopping-title", "1 item");
  await text(".line-info", "Silver");
  assert.equal(await find(".bag-line").count(), 1);
  await text(".bag-total", "270");
  await page.goto("http://127.0.0.1:5586/products/hamper");
  await find(".purchase").waitFor();
  await checkClearance(".purchase");
  assert.deepEqual(errors,[]);
  console.log("Navigation, persistence, stock, quantity, pricing, coupon, checkout, move, removal and console checks passed.");
} catch(error) {
  console.error(errors, page.url(), (await find("main").innerText()).slice(0,320));
  throw error;
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
