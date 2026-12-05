const cache = new Map();
const queue = [];
let activeRequests = 0;
const apiRoot = "https://pokeapi.co/api/v2/";

// Load a few supporting resources at a time instead of flooding the API.
function runQueue() {

  while (activeRequests < 6 && queue.length) {

    const { url, resolve, reject } = queue.shift();
    activeRequests += 1;

    fetch(url).then(async response => {

      if (!response.ok) throw new Error(`PokéAPI request failed (${response.status}).`);

      return response.json();

    }).then(resolve, reject).finally(() => {

      activeRequests -= 1;
      runQueue();

    });

  }

}

// Reuse species, evolution, type, ability, and move data. Allow failed requests to retry.
export function getDetailsResource(resource) {

  const url = new URL(resource, apiRoot);

  if (url.origin !== "https://pokeapi.co" || !url.pathname.startsWith("/api/v2/")) {

    return Promise.reject(new Error("Invalid Pokémon resource."));

  }

  const key = url.href;

  if (!cache.has(key)) {

    const request = new Promise((resolve, reject) => {

      queue.push({ url: key, resolve, reject });
      runQueue();

    }).catch(error => {

      cache.delete(key);
      throw error;

    });

    cache.set(key, request);

  }

  return cache.get(key);

}

// Pick an English entry and clean up line breaks supplied by the games.
export function englishText(entries, field, fallback) {

  const entry = entries?.find(item => item.language.name === "en");

  return entry?.[field]?.replace(/\s+/g, " ").trim() || fallback;

}

// Combine both defending types, including weaknesses, resistances, and immunities.
export function calculateMatchups(types) {

  const multipliers = new Map();

  for (const type of types) {

    for (const [relation, multiplier] of [
      ["double_damage_from", 2],
      ["half_damage_from", 0.5],
      ["no_damage_from", 0],
    ]) {

      for (const attacker of type.damage_relations[relation]) {

        multipliers.set(attacker.name, (multipliers.get(attacker.name) ?? 1) * multiplier);

      }

    }

  }

  return [...multipliers].map(([name, multiplier]) => ({ name, multiplier }))
    .sort((a, b) => b.multiplier - a.multiplier || a.name.localeCompare(b.name));

}

// Use the official illustrations for the Normal and Shiny choices.
export function artworkOptions(pokemon) {

  const official = pokemon.sprites.other?.["official-artwork"];

  return {
    normal: official?.front_default,
    shiny: official?.front_shiny,
  };

}
