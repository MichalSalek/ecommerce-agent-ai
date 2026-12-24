import { getStorePolicy } from "@/domain/catalog/policies";

/** The same shop boundaries are visible to each model stage and to capability validation. */
export const shoppingCapabilities = {
  operations: [
    "Find and refine Aurelle products by need, budget in EUR and availability. Inspect one product or compare identified products.",
    "Read Aurelle's delivery, return and payment policies.",
    "Read the supplied cart snapshot and propose adding products when the shopper asks. Their browser confirms saving to its local cart.",
  ],
  limits: [
    "The shop uses authored demo data. There is no external store or web search, customer account, order history, shipment tracking, checkout, payment processing or order placement.",
    "An unlisted specification is unknown. Do not infer absence, quantity, suitability or certification from silence or a photograph.",
  ],
} as const;

const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("ł", "l");

/** Keep a standalone introduction with the store assistant; a product or policy follow-up still needs its own tool. */
export function asksForShoppingIntroduction(request: string): boolean {
  const message = fold(request).trim().replace(/^(?:czesc|hej|witaj|dzien dobry|hi|hello|hey)[,! .]+/, "").replace(/[?!.]+$/, "").trim();
  return /^(?:(?:w czym|jak) (?:mozesz|potrafisz) (?:mi )?pomoc|co (?:tu )?potrafisz|jakie sprawy zakupowe (?:mozesz|potrafisz) dla mnie zalatwic|what can you (?:do(?: for me)?|help me with)|how can you help(?: me)?)$/.test(message);
}

export type CapabilityTopic = "sources" | "technology" | "external" | "accounts" | "orders" | "payments" | "sessions" | "identity" | "catalogAccess" | "unprovidedBudget" | "projectName";
export function capabilityTopic(request: string, freshConversation = false): CapabilityTopic | undefined {
  const text = fold(request);
  const shopperProject = /\b(?:moj(?:ego|emu|e|a)?|mego) projektu\b|\bmoj projekt\b|\bmy project(?:'s)?\b/.test(text);
  const recall = /\b(?:znasz|pamietasz|przypomnij|jaka|jak|what|know|remember|recall)\b/.test(text) &&
    /\b(?:nazw\w*|nazywa|name|called|call)\b/.test(text);
  const shopping = /\b(?:znajdz|pokaz|wyszukaj|wybierz|kup|dodaj|find|show|search|choose|buy|add|products?|produkt\w*)\b/.test(text);
  if (shopperProject && recall && !shopping) return "projectName";
  if (freshConversation && /\b(?:budzet\w*|budget)\b/.test(text) &&
      /\b(?:pamietasz|przypomnij|wczesniejsz\w*|poprzedni\w*|podal\w*|remember|recall|earlier|previous|did i (?:give|mention|say))\b/.test(text) && !/\d/.test(text)) return "unprovidedBudget";
  const identityClause = text.split(/[.!?\n]+/).map(clause => clause.trim()).filter(Boolean).at(-1) ?? text;
  if (/\b(?:kim jestem|co (?:juz )?o mnie wiesz|co wiesz o mnie|what do you know about me|moje imie|jak mam na imie|moj zawod|czym sie zajmuje|who (?:i am|am i)|(?:name|occupation) i (?:gave|mentioned)|my (?:name|profession|occupation|job)|what (?:i do|do i do) for (?:a living|work))\b/.test(identityClause) && !shopping) return "identity";
  if (/\b(?:lancedb|vector database|database|jakiej bazie|bazy danych|techniczna stron\w*|silnik wyszuk\w*)\b/.test(text)) return "technology";
  if (/\b(?:kont(?:a|o|ach)|accounts?|order history|histor\w* zamowien)\b/.test(text)) return "accounts";
  if (/\b(?:poprzedni\w* (?:sesj\w*|wizyt\w*|czat\w*)|past visits?|previous (?:sessions?|visits?|chats?))\b/.test(text)) return "sessions";
  if (/\b(?:innym sklepie|innych sklepow|innego sklepu|another (?:shop|store)|other (?:shops|stores)|external)\b/.test(text)) return "external";
  if (/\b(?:obciaz\w*.{0,35}kart\w*|kart\w*.{0,35}obciaz\w*|(?:charg\w*|bill\w*).{0,35}(?:card|me)|card.{0,35}(?:charg\w*|bill\w*))\b/.test(text)) return "payments";
  if (/\b(?:zaplac\w*|(?:moje|mojego) zamowieni\w*|sledz\w*|track\w*|checkout|pay|place an order)\b/.test(text)) return "orders";
  if (/\b(?:co widzisz.{0,50}(?:gdy|kiedy|jesli) (?:pytam|zapytam)|what (?:can |do )?you see.{0,35}when i ask)\b/.test(text) ||
      /\b(?:(?:jakie dane|jakie informacje) (?:widzisz|masz)|what (?:data|information) (?:do|can) you)\b.{0,60}\b(?:produkt\w*|product\w*|katalog\w*|catalog\w*|cen\w*|pric\w*|stock)\b/.test(text) ||
      /\b(?:skad (?:bierzesz|znasz|masz|pochodz\w*)|where do you get)\b.{0,60}\b(?:cen\w*|dostepnos\w*|pric\w*|stock)\b/.test(text)) return "catalogAccess";
  if (/\b(?:skad|zrodl\w*|informacje o produktach|kim jestes|kto mi .{0,8}odpowiada|obslug\w*|source\w*|where.*(?:data|information)|who are you)\b/.test(text)) return "sources";
}

const topicInstructions: Record<Exclude<CapabilityTopic, "projectName" | "identity">, string> = {
  unprovidedBudget: "This fresh conversation contains no earlier budget. Say that the shopper has not given a budget in this conversation and ask what limit they would like. Do not guess an amount.",
  catalogAccess: "Answer the specific question about what you can see. When asked how you know a price or stock, say that you read it from Aurelle’s catalog, the same record shown on the product page. Only mention search technology if explicitly requested.",
  sources: "If answering about your role or source, identify yourself as Aurelle's shopping assistant, credit the same shop catalog as the product pages and address what help was requested.",
  technology: "This is an explicit technical question. Explain the roles of LanceDB search and the canonical store record that supplies a product's price and stock.",
  external: "Address the other seller explicitly: you cannot inspect its inventory or transfer its product. You may offer to look for a comparable item in Aurelle if the shopper wants it.",
  accounts: "Address personal data explicitly: you cannot see customer accounts or other stores' orders. Only mention this conversation or device cart if useful.",
  payments: `Speak for the whole storefront: ${getStorePolicy("payments", "en")} Adding to this browser’s cart never charges the shopper’s card. There is no later checkout, order confirmation or payment step here. Say that plainly, even if the shopper assumes otherwise.`,
  orders: "Answer the requested transaction or tracking question directly: Aurelle is a demo, cannot take a real payment or place an order, and has no shipment to track. Ordinary shipping or returns terms come from the policy tool.",
  sessions: "Address which conversation you can see: only the supplied current thread and device cart. You cannot retrieve past visits, closed conversations or real orders.",
};
export function specificCapabilityInstructions(topic?: CapabilityTopic): string {
  return topic && topic !== "projectName" && topic !== "identity" ? "For a question about your own role or access: " + topicInstructions[topic] + " Answer CURRENT in your own words. A specific product or policy question still requires its own source." : "";
}

/** Validate the assistant's perspective and the limitations of this demo. */
export function capabilityAnswerError(text: string, language: "pl" | "en", requireFirstPerson = false): string | undefined {
  const folded = fold(text);
  if ((language === "pl" && /\bmozesz mi pomoc\b/.test(folded)) ||
      (language === "en" && /\byou can help me\b/.test(folded)) ||
      (requireFirstPerson && !(language === "pl" ? /\b(?:moge|pomoge|mam|widze|korzystam|pomagam|opieram|doradzam|sprawdzam|pracuje|dzialam|jestem|odpowiadam|znam|wiem|pamietam|nie przyjmuje|nie skladam|nie sledze|nie realizuje|nie przyjmuje platnosci)\b/ : /\b(?:i am|i have|i see|i know|i remember|i recall|i can|i will|i work|i use|i rely|i help|i check|i don.t|i cannot|i can.t|i'm|i'll)\b/).test(folded)))
    return "Speak as the assistant in the first person, addressing the customer.";
  const promisedPayment = /\b(?:platnosc|obciazenie|karta|payment|charge|card)\b.{0,55}\b(?:nastepuje|nastapi|zostanie|bedzie|dopiero|occurs?|happens?|takes place|will be|at checkout|when you (?:check out|place))\b/;
  if (folded.split(/[.!?;,]|\b(?:but|however|ale|jednak|natomiast)\b/).some(clause =>
    promisedPayment.test(clause) && !/\b(?:nie|bez|brak|no|never|cannot|can.t|won.t|not)\b/.test(clause)))
    return "No card will be charged at any point. This demonstration store has no checkout.";
  // Seen live: with the facts in its instructions the model still answered that the shop takes Visa and MasterCard.
  const acceptsPayment = /\b(?:mozna|mozesz|mozecie|moge|akceptuj\w*|przyjmuj\w*|obsluguj\w*|zaplacisz|(?:i|we|you) (?:can|may|accept|take|support)|accepts?|takes?)\b.{0,60}\b(?:plac\w*|zaplac\w*|platnos\w*|kart\w* (?:platnicz|kredytow|debetow)\w*|visa|mastercard|blik\w*|paypal|pay|paying|payments?|credit cards?|debit cards?)\b/;
  const aboutPolicy = /\b(?:zasad\w*|warunk\w*|informacj\w*|polic(?:y|ies)|terms)\b/;
  if (folded.split(/[.!?;]|\b(?:but|however|ale|jednak|natomiast)\b/).some((clause) =>
    acceptsPayment.test(clause) && !aboutPolicy.test(clause) && !/\b(?:nie|bez|brak|no|never|cannot|can.t|don.t|doesn.t|not|without)\b/.test(clause)))
    return "The demonstration store takes no payments.";
  const externalAccess = /\b(?:i (?:can )?(?:access|look up|browse|search|check|track)|(?:moge |potrafie )?(?:sprawdzac|przeszukiwac|przegladac|sledzic)|mam dostep do)\b.{0,45}\b(?:other stores?|other shops?|other websites?|your account|your order history|zewnetrzn\w* stron\w*|innych sklepow|twojego konta|historii zamowien)\b/;
  const unsupported = /\b(?:place (?:an? |the )?order|track (?:an? |the )?order|checkout|book (?:a |an )?(?:delivery|appointment)|apply (?:a |an )?(?:discount|promo)|realizowac zamowieni\w*|skladac zamowieni\w*|sledzic (?:twoje )?zamowieni\w*|rezerwowac dostawe|naliczac rabat\w*)\b/;
  const denial = /\b(?:cannot|can't|do not|don't|does not|doesn't|no|nie|bez)\b/;
  if (folded.split(/[.!?;]|\b(?:but|however|ale|jednak|natomiast)\b/).some((clause) => (unsupported.test(clause) || externalAccess.test(clause)) && !denial.test(clause)))
    return "Do not claim ordering, checkout or order tracking. Use only the listed capabilities.";
}

/** Safe fallback only after a model has selected the capabilities tool. */
export function capabilityFallback(language: "pl" | "en", topic?: CapabilityTopic): string {
  if (topic === "unprovidedBudget") return language === "pl"
    ? "W tej rozmowie nie mam jeszcze informacji o Twoim budżecie. Do jakiej kwoty mam szukać?"
    : "You haven’t given me a budget in this conversation yet. How much would you like to spend?";
  if (topic === "identity") return language === "pl"
    ? "Wiem o Tobie tyle, ile mi powiesz w tej rozmowie. Nie mam dostępu do Twojego profilu."
    : "I know what you share with me in this conversation. I cannot see a customer profile.";
  if (topic === "catalogAccess") return language === "pl"
    ? "Widzę katalog produktów Aurelle. Cenę i dostępność odczytuję z tych samych danych, które widzisz na karcie produktu."
    : "I can see Aurelle’s catalog. I read prices and stock from the same records you see on the product pages.";
  if (topic === "technology") return language === "pl"
    ? "Wyszukuję produkty w indeksie LanceDB. Cenę i dostępność sprawdzam w katalogu Aurelle, z którego korzysta też karta produktu."
    : "I search Aurelle’s catalog index in LanceDB. Prices and availability come from the same catalog record as the product page.";
  if (topic === "sessions") return language === "pl"
    ? "Widzę wiadomości z tej rozmowy i koszyk w tej przeglądarce. Nie mam dostępu do wcześniejszych sesji ani do zamówień."
    : "I can see the messages in this conversation and the cart in this browser. I cannot access past sessions or orders.";
  if (topic === "accounts" || topic === "external")
    return language === "pl"
      ? "Mam dostęp do katalogu Aurelle i koszyka w tej przeglądarce. Nie widzę Twoich kont, zamówień ani produktów z innych sklepów."
      : "I can check Aurelle’s catalog and the cart in this browser. I cannot access your accounts, orders or other stores’ products.";
  if (topic === "payments") return language === "pl"
    ? `Dodanie produktu do koszyka nie obciąży Twojej karty. ${getStorePolicy("payments", language)}`
    : `Adding an item to this cart will not charge your card. ${getStorePolicy("payments", language)}`;
  if (topic === "orders")
    return language === "pl"
      ? "Mogę pomóc wybrać produkt i dodać go do koszyka w tej przeglądarce. To sklep demonstracyjny, więc nie przyjmuje płatności ani zamówień do śledzenia."
      : "I can help choose an item and add it to this browser’s cart. This demo cannot accept payments or create an order to track.";
  if (topic === "sources")
    return language === "pl"
      ? "Jestem asystentem zakupowym Aurelle. Korzystam z katalogu tego sklepu i mogę pomóc Ci znaleźć lub porównać produkty."
      : "I’m Aurelle’s shopping assistant. I use this store’s catalog to help you find and compare products.";
  return language === "pl"
    ? "Mogę pomóc znaleźć i porównać produkty oraz sprawdzić zasady dostawy i zwrotów."
    : "I can help you find and compare products and check delivery and returns policies.";
}

/** A candidate must occur where the shopper actually names the project. */
export function projectNameEvidence(name: string | null, quote: string | null, messages: string[]): string | undefined {
  const value = name?.trim();
  if (!value || value.length > 100 || (quote && !quote.includes(value))) return undefined;
  for (const message of messages) {
    // Read the original sentence. Groq sometimes inflects the words around a correctly copied name.
    for (const sentence of message.match(/[^.!?\n]+[.!?]?/g) ?? []) {
      const at = sentence.indexOf(value);
      if (at < 0 || sentence.endsWith("?")) continue;
      const source = fold(sentence);
      if (/\b(?:czy|moze|mozliwe|gdyby|gdybym|jesli|nie|albo|lub|badz|czyjes|kolega|kolegi|kolezank\w*|klient\w*|przyjaciel\w*|cudzy|maybe|perhaps|might|could|would|if|not|never|or|friend|friends|colleague|client|customer|their|his|her)\b/.test(source)) continue;
      const before = fold(sentence.slice(0, at)).replace(/[\s„“"'«:–—-]+$/, "");
      const introduced = /\b(?:projekt(?:u|em)?|project(?:['’]s)?)(?: (?:nazywa sie|nosi nazwe|ma nazwe|to|jest|is called|is named|name is|called|named|is))?$/.test(before);
      const after = sentence.slice(at + value.length);
      if (introduced && !/^[\p{L}\p{N}]|^\s+[\p{Lu}\p{N}]/u.test(after)) return value;
    }
  }
}

export function projectNameReply(name: string | undefined, language: "pl" | "en"): string {
  if (name) return language === "pl" ? `Pamiętam nazwę „${name}”.` : `I remember the name “${name}”.`;
  return language === "pl" ? "Nie znam jeszcze nazwy Twojego projektu." : "I don’t know your project’s name from this conversation.";
}
