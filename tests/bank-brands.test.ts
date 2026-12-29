import assert from "node:assert/strict";
import { test } from "node:test";
import { matchBankBrand } from "../src/lib/bank-brands";
import { displayInstitution, institutionLogoUrl } from "../src/lib/accounts";
import { creditCardTheme } from "../src/lib/credit-card-theme";

test("identifica Sicredi em nomes de cooperativa", () => {
  assert.equal(matchBankBrand("Sicredi")?.id, "sicredi");
  assert.equal(
    matchBankBrand("Banco Cooperativo Sicredi S.A.")?.id,
    "sicredi",
  );
  assert.equal(
    matchBankBrand("Cooperativa de Crédito Sicredi União RS")?.id,
    "sicredi",
  );
  assert.equal(matchBankBrand("748")?.id, undefined);
  assert.equal(matchBankBrand("banco 748")?.id, "sicredi");
  assert.equal(matchBankBrand("01181521")?.id, "sicredi");
});

test("não confunde Inter com Visa Internacional", () => {
  assert.equal(matchBankBrand("Visa Internacional"), null);
  assert.equal(matchBankBrand("Banco Inter")?.id, "inter");
  assert.equal(matchBankBrand("Inter")?.id, "inter");
});

test("reconhece bancos principais e cooperativas", () => {
  assert.equal(matchBankBrand("Nubank")?.id, "nubank");
  assert.equal(matchBankBrand("Itaú Unibanco")?.id, "itau");
  assert.equal(matchBankBrand("Sicoob Credicitrus")?.id, "sicoob");
  assert.equal(matchBankBrand("Mercado Pago")?.id, "mercadopago");
  assert.equal(matchBankBrand("PicPay")?.id, "picpay");
  assert.equal(institutionLogoUrl("Bradesco"), "/institutions/bradesco.svg");
  assert.equal(institutionLogoUrl("Modal"), null);
});

test("displayInstitution usa o registro mesmo com nome de conexão genérico", () => {
  assert.equal(
    displayInstitution(
      {
        institution: "MeuPluggy",
        name: "Conta",
        originalName: "Sicredi União",
        itemId: "c1",
      },
      [{ id: "c1", name: "Minha conexão" }],
    ),
    "Sicredi",
  );
});

test("tema do cartão usa o nome original e o banco", () => {
  assert.equal(
    creditCardTheme({
      institution: "Sicredi",
      name: "Cartão da viagem",
      originalName: "Visa Internacional",
    }),
    "sicredi",
  );
  assert.equal(
    creditCardTheme({
      institution: "Nubank",
      name: "Roxinho",
      originalName: "Ultravioleta",
    }),
    "ultravioleta",
  );
  assert.equal(
    creditCardTheme({
      institution: "Itaú",
      name: "Personnalité",
      originalName: "Personnalité",
    }),
    "itau",
  );
  assert.equal(
    creditCardTheme({
      institution: "Carteira",
      name: "Cartão local",
      originalName: "Cartão local",
    }),
    "generic",
  );
});
