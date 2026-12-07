const artworkKey = "pokemon-trainer-hub-artwork";

export function readSavedValue(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveValue(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeSavedValue(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

// Keep the preference usable even when browser storage is unavailable.
function readArtworkPreference() {
  try {
    return localStorage.getItem(artworkKey) === "shiny";
  } catch {
    return false;
  }
}

let shiny = readArtworkPreference();

export function prefersShiny() {
  return shiny;
}

export function saveArtworkPreference(value) {
  shiny = Boolean(value);
  try {
    localStorage.setItem(artworkKey, shiny ? "shiny" : "normal");
    return true;
  } catch {
    return false;
  }
}
