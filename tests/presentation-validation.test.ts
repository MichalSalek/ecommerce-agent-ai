import assert from "node:assert/strict";
import test from "node:test";
import { products } from "../src/data/products";
import {
  validatePresentation,
  type Evidence,
} from "../src/application/chat/presentation-validation";
import type { PresentedAnswer } from "../src/application/chat/native-tools";

const product = products[0];
const details: Evidence = {
  id: "details",
  tool: "getProductDetails",
  input: {},
  output: { productIds: [product.id] },
  productIds: [product.id],
};
const policy: Evidence = {
  id: "policy",
  tool: "getPolicy",
  input: { topic: "delivery" },
  output: { policy: "Delivery costs 4 EUR." },
  productIds: [],
};
const present = (text: string, evidence: Evidence[] = [details]) =>
  validatePresentation(
    {
      text,
      language: "en",
      evidenceIds: evidence.map((item) => item.id),
      productIds: [],
      view: "none",
    } as PresentedAnswer,
    evidence,
  );

test("an amount typed by the model is rejected in every notation", () => {
  for (const amount of ["9999 €", "9999€", "9999 €.", "€9999", "€ 9999", "9999 EUR", "9999 euro", "9999 euros", "9999,50 €"])
    assert.throws(() => present(`It costs ${amount} today`), /Unverified monetary amount/, amount);
});

test("a foreign currency is rejected before and after the number", () => {
  for (const amount of ["$12", "12 $", "12 £", "£12", "12 zł", "12zł.", "12 złotych", "12 PLN", "12.50 USD"])
    assert.throws(() => present(`It costs ${amount} today`), /priced in EUR/, amount);
});

test("placeholders and amounts confirmed by the shop policy still pass", () => {
  assert.equal(present(`It costs [[price:${product.id}]].`), `It costs ${product.price.toFixed(2)} EUR.`);
  for (const amount of ["4 €", "4€", "€4", "4 EUR"])
    assert.equal(present(`Delivery is ${amount} here.`, [policy]), `Delivery is ${amount} here.`);
  assert.equal(present("There are 12 European makers.", [policy]), "There are 12 European makers.");
});
