// Run after npm run build with node tests/gift-assistant.browser.js.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({ configFile: false, preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge" });
const user = { id: 17, name: "Test Customer", role: "customer" };
const products = Array.from({length:4}, (_,i) => ({
  id:i+1, name:"Gift " + i, slug:"gift-" + i, price:500, effective_price:450,
  main_image:"/images/products/watch.webp"
}));

async function run(width) {
  const mobile = width < 640;
  const height = 820;
  const page = await browser.newPage({
    viewport:{width,height}, isMobile:mobile, hasTouch:mobile,
    reducedMotion: width===360 ? "reduce" : "no-preference"
  });
  page.setDefaultTimeout(7000);
  const errors = [], requests = [], warnings = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if(m.type()==="error") warnings.push(m.text()); });
  let mode = "slow";
  await page.addInitScript(u => {
    localStorage.setItem("magix-auth-hints",JSON.stringify({customer:u}));
  },user);
  await page.route("**/*",async route=>{
    const req=route.request();
    const url=new URL(req.url());
    const path=url.pathname;
    if(url.hostname!=="127.0.0.1") return route.abort();
    if(!path.startsWith("/api/")) return route.continue();
    if(path==="/api/auth/refresh/") return route.fulfill({json:{user,token:"test-session"}});
    if(path==="/api/ai/recommendation-sessions/") {
      assert.deepEqual(req.postDataJSON(),{shopping_intent:"gift"});
      return route.fulfill({json:{session:{id:"session-1",revision:0}}});
    }
    if(path.endsWith("/turns/")) {
      const body=req.postDataJSON();
      requests.push(body);
      assert.equal(path,"/api/ai/recommendation-sessions/session-1/turns/");
      assert.equal(req.headers().authorization,"Bearer test-session");
      assert.deepEqual(Object.keys(body).sort(),["action","message","request_id","revision"]);
      assert.equal(body.action,"message");
      assert.match(body.request_id,/^[0-9a-f-]{36}$/);
      if(mode==="down") return route.abort("connectionrefused");
      if(mode==="malformed") return route.fulfill({json:{reply:{bad:true}}});
      if(mode==="slow") await new Promise(resolve=>setTimeout(resolve,1100));
      const session={id:"session-1",revision:body.revision+1};
      return route.fulfill({json:{session,reply:mode==="text"?"Hello!":"Here are my picks. https://example.org/"+"X".repeat(300),
        products:mode==="text"?[]:products}});
    }
    if(path==="/api/products/gift-0/") return route.fulfill({json:products[0]});
    if(path.endsWith("/stream/")) return route.fulfill({contentType:"text/event-stream",body:": ok\n\n"});
    return route.fulfill({json:[]});
  });

  const launcher=page.locator(".gift-launcher");
  const panel=page.locator("#gift-panel");
  const field=panel.locator("textarea");
  const send=panel.getByRole("button",{name:"Send message"});
  const retry=panel.getByRole("button",{name:"Try again"});
  const close=panel.getByRole("button",{name:"Close chat"});
  const chips=panel.locator(".chat-chips button");
  const results=panel.locator(".chat-product");
  const open=async()=>{
    await launcher.click();
    await field.waitFor();
    await page.waitForTimeout(250);
    assert.equal(await launcher.isVisible(),false);
    assert.ok(await field.evaluate(el=>document.activeElement===el));
  };
  try {
    await page.goto(server.resolvedUrls.local[0]+"cart");
    assert.match(await page.locator("meta[name=viewport]").getAttribute("content"),/interactive-widget=resizes-content/);
    await launcher.waitFor();
    assert.equal(await launcher.getAttribute("aria-label"),"Open AI Gift Finder chat assistant");
    assert.equal(await launcher.locator("svg").count(),1);
    assert.equal((await launcher.boundingBox()).width,width<768?48:56);
    assert.equal((await launcher.locator(".gift-badge").boundingBox()).width,18);
    if(!mobile){
      await launcher.hover();
      assert.ok(await launcher.locator(".gift-tip").isVisible());
      await page.mouse.move(0,0);
      await page.keyboard.press("Tab");
      await launcher.focus();
      assert.ok(await launcher.locator(".gift-tip").isVisible());
    }
    await open();
    const box=await panel.boundingBox();
    assert.equal(box.width,mobile?width:380);
    assert.equal(box.height,mobile?height:560);
    assert.equal(await chips.count(),3);
    assert.equal(await field.evaluate(el=>getComputedStyle(el).fontSize),"16px");
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY),"hidden");
    await field.fill("   ");
    await field.press("Enter");
    assert.ok(await send.isDisabled());
    await field.fill("a".repeat(320));
    assert.equal((await field.inputValue()).length,300);
    await field.fill("1\n2\n3\n4\n5");
    assert.ok((await field.boundingBox()).height<=118);
    await field.fill("");
    if(mobile) {
      // Simulate a software keyboard resizing the content viewport.
      await page.setViewportSize({width,height:420});
      await page.waitForTimeout(200);
      const entry=await send.boundingBox();
      assert.ok(entry.y+entry.height<=420 && entry.y>0);
    }
    await chips.first().click();
    await panel.locator(".chat-typing").waitFor();
    assert.equal(await chips.count(),0);
    assert.equal(await panel.locator(".mine").count(),1);
    await field.fill("next");
    assert.ok(await send.isDisabled());
    await field.press("Enter");
    await results.first().waitFor();
    assert.equal(requests.length,1);
    assert.equal(requests[0].revision,0);
    assert.equal(requests[0].message,"Birthday gift for my mom");
    assert.equal(await results.count(),4);
    assert.match(await results.first().innerText(),/450/);
    assert.ok(await panel.locator(".chat-results").evaluate(el=>el.scrollWidth>el.clientWidth));
    assert.ok(await panel.locator(".chat-log").evaluate(el=>el.scrollWidth===el.clientWidth && el.scrollHeight-el.clientHeight-el.scrollTop<3));
    if(mobile) await page.setViewportSize({width,height});
    await page.keyboard.press("Escape");
    await panel.waitFor({state:"hidden"});
    await open();
    assert.equal(await results.count(),4);
    mode="text";
    await field.fill("Hello");
    await field.press("Shift+Enter");
    await field.press("A");
    await field.press("Enter");
    await panel.getByText("Hello!",{exact:true}).waitFor();
    assert.equal(requests[1].message.toLowerCase(),"hello\na");
    assert.equal(requests[1].revision,1);
    assert.equal(await results.count(),4);
    mode="down";
    await field.fill("Another gift");
    await send.click();
    await retry.waitFor();
    mode="text";
    await retry.click();
    await panel.locator(".chat-typing").waitFor({state:"hidden"});
    await panel.getByText("Hello!",{exact:true}).nth(1).waitFor();
    assert.deepEqual(requests[2],requests[3]);
    assert.equal(await panel.locator(".mine").count(),3);
    mode="malformed";
    await field.fill("More");
    await send.click();
    await retry.waitFor();
    assert.ok(warnings.some(m=>m.includes("unexpected response")));
    await close.click();
    await panel.waitFor({state:"hidden"});
    await open();
    await results.first().click();
    await page.waitForURL("**/products/gift-0");
    await panel.waitFor({state:"hidden"});
    await page.reload();
    await open();
    assert.equal(await chips.count(),3);
    assert.equal(await results.count(),0);
    assert.deepEqual(errors,[]);
    console.log(width,"passed",box);
  } catch(error) {
    console.error(width,errors,warnings.slice(-3),await panel.innerText());
    throw error;
  } finally {await page.close();}
}

try {
  await Promise.all([360,390,768,1280].map(run));
} finally {
  await browser.close();
  await server.close();
}
