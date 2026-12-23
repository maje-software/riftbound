// Check every shelf, including locked stock, then compare purchased gear and tonics to their inventory pictures.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const summary = await page.evaluate(async () => {
    const { state, bag, lootState } = await import('/src/core/state.js');
    const { VENDORS } = await import('/src/items/vendors.js');
    const { offers, buyOffer, costText } = await import('/src/items/shop.js');
    const { renderShop, merchantPanel } = await import('/src/ui/panels.js');
    const { itemArt } = await import('/src/ui/icons.js');
    const { equipmentModel } = await import('/src/render/catalogue.js');
    const { miniatureRelic } = await import('/src/render/relicArt.js');
    const { orders } = await import('/src/items/regalia.js');
    // A framed tile can look populated even if a class pose hid the entire item. Check the unframed models.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.translate(32, 32);
    for (const id of Object.keys(orders)) {
      for (const it of VENDORS.maw.wares) {
        ctx.clearRect(-32, -32, 64, 64);
        miniatureRelic(ctx, equipmentModel(it, it.equipSlot, id), 48, 1);
        if (!ctx.getImageData(0, 0, 64, 64).data.some((c, i) => i % 4 === 3 && c > 60))
          throw Error('Missing model for ' + id + ' · ' + it.name);
      }
    }
    const inventories = { ...VENDORS, vesper: { wares: offers } };
    const urls = new Set();
    let count = 0;
    merchantPanel.style.display = 'grid';
    for (const [id, { wares }] of Object.entries(inventories)) {
      state.shopOpen = id;
      lootState.coins = 1e6;
      renderShop();
      const rows = document.querySelectorAll('#shopOffers .shopOffer');
      if (rows.length !== wares.length) throw Error('Incomplete shelf at ' + id);
      const seen = new Set();
      for (const [index, w] of wares.entries()) {
        const row = rows[index],
          icon = row.querySelector('.relicIcon'),
          button = row.querySelector('[data-buy]');
        if (!icon?.offsetWidth || !row.textContent.includes(costText(w.cost))) throw Error('Missing art or price for ' + w.name);
        if (Number(button.dataset.buy) !== index || button.disabled !== !!w.can?.()) throw Error('Wrong action for ' + w.name);
        const url = getComputedStyle(icon).backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
        if (!url || seen.has(url)) throw Error('Missing or duplicated picture at ' + id + ' for ' + w.name);
        seen.add(url);
        urls.add(url);
        count++;
        if (id !== 'vesper' && !w.tonic && !w.equipSlot) continue;
        // Exercise fixed item grants directly to inspect all faction and raid rewards without changing reputation.
        if (id === 'vesper') buyOffer(index);
        else w.give();
        const item = w.tonic ? bag.find((it) => it.tonic === w.tonic) : bag.at(-1);
        const sample = document.createElement('div');
        sample.innerHTML = itemArt(item);
        if (sample.firstChild.style.backgroundImage !== icon.style.backgroundImage) throw Error('Bag mismatch for ' + w.name);
      }
    }
    await Promise.all(
      [...urls].map(async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
      }),
    );
    return { shops: Object.keys(inventories).length, offers: count, images: urls.size };
  });
  assert.deepEqual(errors, []);
  console.log('Merchant icons passed', summary);
} finally {
  await browser.close();
}
