import { test } from "node:test";
import assert from "node:assert/strict";
import { capabilityAnswerError, capabilityFallback } from "../src/application/chat/shop-capabilities";

test("an answer that promises a payment is refused, and an honest one is not", () => {
  for (const [text, language] of [
    ["Tak, w naszym sklepie można płacić kartą płatniczą – akceptujemy Visa, MasterCard i inne popularne karty.", "pl"],
    ["Możesz zapłacić BLIKIEM albo przelewem.", "pl"],
    ["Yes, we accept Visa and Mastercard at Aurelle.", "en"],
    ["You can pay by card when you order.", "en"],
  ] as const) assert.ok(capabilityAnswerError(text, language), text);
  for (const [text, language] of [
    ["Nie, to sklep demonstracyjny, więc nie przyjmuję płatności. Mogę dodać produkt do koszyka w tej przeglądarce.", "pl"],
    ["Mogę sprawdzić zasady płatności i zwrotów.", "pl"],
    ["I can't take payments, but I can add a product to the cart on this device.", "en"],
    ["I can read the delivery, return and payment policies.", "en"],
    ["Jestem asystentem zakupowym Aurelle. Mogę przeszukiwać katalog, porównywać produkty i sprawdzać ceny.", "pl"],
  ] as const) assert.equal(capabilityAnswerError(text, language), undefined, text);
  for (const topic of ["payments", "orders", undefined] as const) for (const language of ["pl", "en"] as const)
    assert.equal(capabilityAnswerError(capabilityFallback(language, topic), language), undefined);
});
