import { test } from "node:test";
import assert from "node:assert/strict";
import { productAskedAbout } from "../src/application/chat/product-references";

test("a yes-or-no question identifies its product by name or by type and material", () => {
  for (const [text, id] of [
    ["Czy mogę wlać wrzątek do szklanej karafki?", "carafe"],
    ["Can I pour boiling water into the glass carafe?", "carafe"],
    ["Czy Patio sofa jest wodoodporna?", "patio-sofa"],
    ["Is the Patio sofa waterproof?", "patio-sofa"],
  ] as const) assert.equal(productAskedAbout(text), id, text);
});

test("a search, a purchase, a comparison or an unclear product stays with the model", () => {
  for (const text of [
    "Czy macie szklaną karafkę?", "Do you have a glass carafe?", "Czy jest karafka?", "Szukam szklanej karafki.", "Can I add the glass carafe to my cart?",
    "Is the Glass carafe or Ceramic mugs better?", "Czy jest coś podobnego do szklanej karafki?", "Czy mogę zapłacić kartą?", "Is there a glass carafe?",
  ]) assert.equal(productAskedAbout(text), undefined, text);
});
