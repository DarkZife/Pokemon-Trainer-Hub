import { readSavedValue, saveValue, removeSavedValue } from "./storage.js";

const historyKey = "pokemon-trainer-hub-recent-cards";
const limit = 6;

// Store only the small summaries needed to reopen cards, newest first.
export function readRecentCards() {
  const saved = readSavedValue(historyKey, []);
  if (!Array.isArray(saved)) return [];
  const seen = new Set();
  return saved.filter(card => {
    if (!card || typeof card.id !== "string" || !card.id ||
        typeof card.name !== "string" || !card.name || seen.has(card.id)) return false;
    seen.add(card.id);
    return true;
  }).slice(0, limit).map(card => ({
    id: card.id, name: card.name,
    image: typeof card.image === "string" && card.image.startsWith("https://assets.tcgdex.net/") ? card.image : "",
  }));
}

export function rememberCard(cards, card) {
  const updated = [{ id: card.id, name: card.name, image: card.image || "" },
    ...cards.filter(entry => entry.id !== card.id)].slice(0, limit);
  return { cards: updated, saved: saveValue(historyKey, updated) };
}

export function clearRecentCards() {
  return removeSavedValue(historyKey);
}
