import assert from "node:assert/strict";
import { test } from "node:test";
import { institutionLogoUrl } from "../src/lib/accounts";
import { merchantLogoUrl } from "../src/lib/merchants";
import { marketLogoUrl } from "../src/lib/market";

test("sem chave do Logo.dev usa fallbacks locais do demo", () => {
  const previous = process.env.NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY;
  delete process.env.NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY;
  try {
    assert.equal(institutionLogoUrl("Nubank"), "/institutions/nubank.svg");
    assert.equal(institutionLogoUrl("Itaú"), "/institutions/itau.svg");
    assert.equal(institutionLogoUrl("XP Investimentos"), "/institutions/xp.svg");
    assert.equal(institutionLogoUrl("Clear"), "/institutions/clear.png");
    assert.equal(institutionLogoUrl("Sicredi"), "/institutions/sicredi.svg");
    assert.equal(
      institutionLogoUrl("Banco Cooperativo Sicredi S.A."),
      "/institutions/sicredi.svg",
    );
    assert.equal(institutionLogoUrl("Visa Internacional"), null);
    assert.equal(merchantLogoUrl("Uber"), "/merchants/uber.png");
    assert.equal(merchantLogoUrl("Netflix"), "/merchants/netflix.png");
    assert.equal(merchantLogoUrl("Alura"), "/merchants/alura.png");
    assert.equal(marketLogoUrl("ibov"), "/market/b3.png");
    assert.equal(marketLogoUrl("aapl"), "/market/apple.png");
    assert.equal(marketLogoUrl("bbas3"), "/market/bb.png");
    assert.equal(marketLogoUrl("btc"), "/market/bitcoin.png");
    assert.match(String(marketLogoUrl("usd")), /flagcdn\.com/);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY = previous;
  }
});
