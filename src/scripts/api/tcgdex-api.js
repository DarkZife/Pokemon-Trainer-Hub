const tcgDEX_URL = "https://api.tcgdex.net/v2/en";

// Fetch a card list or set and stop requests when the search changes.
async function request(resource, signal) {

  const response = await fetch(`${tcgDEX_URL}/${resource}`, { signal });

  if (!response.ok) throw new Error(`Unable to load trading cards (${response.status}).`);

  return response.json();

}

// Exclude cards without images before the API divides the results into pages.
export function getCards({ name = "", page = 1, pageSize = 25, signal } = {}) {

  const query = new URLSearchParams({
    image: "notnull:",
    "pagination:page": String(page),
    "pagination:itemsPerPage": String(pageSize),
    "sort:field": "name",
    "sort:order": "ASC",
  });

  if (name.trim()) query.set("name", `like:${name.trim()}`);

  return request(`cards?${query}`, signal);

}

// Only offer sets with card artwork, using summaries instead of loading every set.
export async function getSets(signal) {

  const [sets, cards] = await Promise.all([
    request("sets", signal),
    request("cards?image=notnull%3A", signal),
  ]);
  const illustratedSets = new Set();

  for (const card of cards) {

    if (typeof card.image !== "string" || !card.image.trim()) continue;

    // Card IDs end with their local number, for example base1-1.
    const suffix = `-${card.localId}`;

    if (card.id.endsWith(suffix)) {

      illustratedSets.add(card.id.slice(0, -suffix.length));

    }

  }

  return sets.filter(set => illustratedSets.has(set.id));

}

// Get a set's card summaries for searching within that set.
export function getSet(id, signal) {

  return request(`sets/${encodeURIComponent(id)}`, signal);

}

// Get one trading card by its card ID.
export async function getCard(cardId) {

  const identifier = String(cardId ?? "").trim();

  if (!identifier) {

    throw new Error("Enter a card ID.");

  }

  const response = await fetch(
    `${tcgDEX_URL}/cards/${encodeURIComponent(identifier)}`
  );

  if (!response.ok) {

    if (response.status === 404) {

      throw new Error(`No card found for "${identifier}".`);

    }

    throw new Error(`Unable to load card (${response.status}).`);

  }

  return response.json();

}
