import { products } from "@/data/products";
import { productKinds, productTypes } from "@/domain/catalog/taxonomy";
import { MATERIAL_FACTS } from "@/domain/catalog/material-facts";
import { catalogMaterial } from "@/application/catalog/material-language";
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("ł", "l");
const words = (text: string) =>
  fold(text)
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 4);
const englishStems = new Set(
  words(
    products
      .map((product) =>
        [
          product.name,
          product.category,
          product.productKind,
          product.productType,
          product.description,
          product.fullDescription,
          product.material,
          ...product.features,
        ].join(" "),
      )
      .join(" ") +
      " " +
      Object.values({ ...productKinds, ...productTypes })
        .map((value) => value.en)
        .join(" "),
  ).map((word) => word.slice(0, 3)),
);
const polishStems = new Set(
  Object.values({ ...productKinds, ...productTypes })
    .flatMap((value) => words([value.pl, ...value.aliases].join(" ")))
    .map((word) => word.slice(0, 3))
    .filter((stem) => !englishStems.has(stem)),
);
/** Validate encoder input language; this does not translate or interpret shopping intent. */
export function queryLanguageError(query: string | undefined) {
  if (
    query &&
    (/[ąćęłńóśźż]/i.test(query) ||
      words(query).some((word) => polishStems.has(word.slice(0, 3))))
  )
    return {
      error:
        "The encoder accepts English queries. Translate the semantic query to English before retrying (for example, morning coffee).",
      code: "QUERY_LANGUAGE",
    };
}

const materials = Object.keys(MATERIAL_FACTS).flatMap((name) => catalogMaterial(name) ?? []);
/** The only English label of a complete Polish kind or type name. */
function catalogLabel(label: string): string | undefined {
  const options = new Set(
    [...Object.values(productKinds), ...Object.values(productTypes)]
      .filter((entry) => [entry.pl, ...entry.aliases].some((alias) => fold(alias) === label))
      .map((entry) => entry.en),
  );
  return options.size === 1 ? [...options][0] : undefined;
}

/**
 * Translate only a complete, unambiguous catalog label, alone or after one material adjective (“szklana karafka”).
 * Unrecognized qualifiers stay in the query for correction, which costs another model call.
 */
export function canonicalSemanticQuery(query: string): string {
  if (!queryLanguageError(query)) return query;
  const label = fold(query.trim());
  const whole = catalogLabel(label);
  if (whole) return whole;
  const [adjective, ...noun] = label.split(/\s+/);
  const type = catalogLabel(noun.join(" "));
  const keys = new Set(
    materials.filter(({ terms }) => terms.some((term) => fold(term).length >= 4 && adjective.startsWith(fold(term)))).map(({ key }) => key),
  );
  return type && keys.size === 1 ? `${[...keys][0]} ${type}` : query;
}
