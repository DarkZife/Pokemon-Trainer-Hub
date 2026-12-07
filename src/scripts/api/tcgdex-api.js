const tcgDEX_URL = "https://api.tcgdex.net/v2/en";

// Cancel the retry delay immediately when a search is replaced.
function waitToRetry(delay, signal) {
  return new Promise((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer);
      reject(signal.reason || new DOMException("Request canceled", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }, delay);
    if (signal?.aborted) cancel();
    else signal?.addEventListener("abort", cancel, { once: true });
  });
}

// Retry temporary failures twice; invalid requests and canceled searches stop immediately.
async function request(resource, signal) {

  for (let attempt = 0; ; attempt += 1) {
    signal?.throwIfAborted();
    let response;
    try {
      response = await fetch(`${tcgDEX_URL}/${resource}`, { signal });
    } catch (error) {
      if (signal?.aborted || error.name === "AbortError" || !(error instanceof TypeError) || attempt === 2) throw error;
      console.warn("TCGdex network request failed; retrying:", resource, error);
      await waitToRetry(600 * 2 ** attempt, signal);
      continue;
    }

    if (response.ok) return response.json();

    const error = new Error(`Unable to load trading cards (${response.status}).`);
    error.status = response.status;
    if (![408, 429, 500, 502, 503, 504].includes(response.status) || attempt === 2) throw error;

    let delay = 600 * 2 ** attempt;
    const retryAfter = response.headers.get("Retry-After");
    if (retryAfter) {
      const requestedDelay = /^\d+$/.test(retryAfter)
        ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - Date.now();
      if (Number.isFinite(requestedDelay)) delay = Math.max(delay, requestedDelay);
    }
    // Leave long server cooldowns to the manual retry control.
    if (delay > 30000) throw error;
    console.warn("TCGdex request failed; retrying:", resource, error);
    await waitToRetry(delay, signal);
  }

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

  try {
    return await request(`cards/${encodeURIComponent(identifier)}`);
  } catch (error) {
    if (error.status === 404) throw new Error(`No card found for "${identifier}".`, { cause: error });
    throw error;
  }

}
