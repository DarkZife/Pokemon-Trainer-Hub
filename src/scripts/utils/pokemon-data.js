import { getGeneration, getPokemon } from "../api/poke-api.js";

const generations = new Map();
const pokemonCache = new Map();
const GENERATION_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// Clean up API names for display.
export function formatName(name) {

  // Capitalize each part of a name and replace hyphens with spaces.
  return name.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

}

// Fetch only nearby artwork data, with a small limit on simultaneous requests.
const requestQueue = [];
let activeRequests = 0;

// Keep up to 12 requests running, then start the next waiting request.
function runQueue() {

  while (activeRequests < 12 && requestQueue.length) {

    const { id, resolve, reject } = requestQueue.shift();
    activeRequests += 1;

    // Free up a request slot and start the next item in the queue.
    getPokemon(id).then(resolve, reject).finally(() => {

      activeRequests -= 1;
      runQueue();

    });

  }

}

// Reuse Pokémon data we already requested. Failed requests can be tried again.
export function fetchPokemon(id) {

  if (!pokemonCache.has(id)) {

    // Add this Pokémon to the queue and start any available requests.
    const request = new Promise((resolve, reject) => {

      requestQueue.push({ id, resolve, reject });
      runQueue();

    // Remove failed requests from the cache so they can be retried.
    }).catch(error => {

      pokemonCache.delete(id);
      throw error;

    });

    pokemonCache.set(id, request);

  }

  return pokemonCache.get(id);

}

// Get the region names and species lists without loading every Pokémon image.
export async function getRegions() {

  // Load each generation and reuse any generation data already saved.
  const data = await Promise.all(GENERATION_IDS.map(async id => {

    if (!generations.has(id)) generations.set(id, await getGeneration(id));

    return generations.get(id);

  }));

  // Build the region lists and keep them in generation order.
  const regionList = data.map(generation => ({
    id: generation.id,
    name: formatName(generation.main_region.name),

    // Read each species ID from its API address and sort by number.
    species: generation.pokemon_species.map(entry => ({
      name: entry.name,
      id: Number(entry.url.split("/").filter(Boolean).at(-1)),
    })).sort((a, b) => a.id - b.id),
  })).sort((a, b) => a.id - b.id);

  return regionList;

}
