import "../main.js";
import { getCard, getCards, getSet, getSets } from "../api/tcgdex-api.js";
import { tradingCard, cardDetails } from "../components/trading-card.js";
import { readRecentCards, rememberCard, clearRecentCards } from "../utils/recent-cards.js";

const recentGrid = document.querySelector("#recent-card-grid");
const recentStatus = document.querySelector("#recent-cards-status");
const clearHistory = document.querySelector("#clear-recent-cards");
let recentCards = readRecentCards();

function renderRecentCards(message) {
  recentGrid.replaceChildren(...recentCards.map(card => tradingCard(card, openCard)));
  clearHistory.disabled = recentCards.length === 0;
  recentStatus.textContent = message || (recentCards.length
    ? "Your last six viewed cards, newest first."
    : "Open a card to start your recently viewed history.");
}

clearHistory.addEventListener("click", () => {
  const cleared = clearRecentCards();
  recentCards = [];
  renderRecentCards(cleared ? "Recently viewed history cleared." : "History cleared for this visit; browser storage is unavailable.");
});
renderRecentCards();

const form = document.querySelector("#card-search");
const query = document.querySelector("#card-query");
const setSelect = document.querySelector("#card-set");
const grid = document.querySelector("#card-grid");
const status = document.querySelector("#cards-status");
const retry = document.querySelector("#retry-cards");
const previous = document.querySelector("#cards-previous");
const next = document.querySelector("#cards-next");
const pageLabel = document.querySelector("#cards-page");
const dialog = document.querySelector("#card-dialog");
const detailTitle = document.querySelector("#card-dialog-title");
const detailStatus = document.querySelector("#card-detail-status");
const detailContent = document.querySelector("#card-detail-content");
const detailRetry = document.querySelector("#retry-card-detail");
const setStatus = document.querySelector("#set-status");
const setRetry = document.querySelector("#retry-sets");
const setCache = new Map();
const pageSize = 25;
let page = 1;
let controller;
let timer;
let detailRequest = 0;
let selectedCard;

// Load set choices separately so a filter failure does not block card browsing.
async function loadSets() {

  setStatus.textContent = "Finding sets with card images…";
  setRetry.hidden = true;

  try {

    const sets = await getSets();
    setSelect.replaceChildren(new Option("All sets", ""));

    for (const set of sets.sort((a, b) => a.name.localeCompare(b.name))) {

      setSelect.append(new Option(set.name, set.id));

    }

    setSelect.disabled = false;
    setStatus.textContent = "Only sets with card images are listed.";

  } catch (error) {

    console.error("Card set loading failed:", error);
    setStatus.textContent = "Could not load sets. You can still search all cards.";
    setRetry.hidden = false;

  }

}

// Fetch one results page and ignore older requests when the filters change.
async function loadCards() {

  controller?.abort();
  const request = new AbortController();
  controller = request;
  const name = query.value.trim();
  const setId = setSelect.value;
  const requestedPage = page;
  previous.disabled = true;
  next.disabled = true;
  retry.hidden = true;
  grid.replaceChildren();
  grid.setAttribute("aria-busy", "true");
  status.textContent = "Loading cards…";
  pageLabel.textContent = `Page ${page}`;

  try {

    let cards;
    let hasNext;

    if (setId) {

      if (!setCache.has(setId)) setCache.set(setId, await getSet(setId, request.signal));
      // Sort the full set before paging so names stay alphabetical across pages.
      const matches = setCache.get(setId).cards
        .filter(card => card.name.toLowerCase().includes(name.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })
          || a.id.localeCompare(b.id, "en", { numeric: true }));
      cards = matches.slice((requestedPage - 1) * pageSize, requestedPage * pageSize);
      hasNext = matches.length > requestedPage * pageSize;

    } else {

      cards = await getCards({ name, page: requestedPage, pageSize, signal: request.signal });
      hasNext = cards.length === pageSize;

    }

    if (controller !== request) return;
    grid.replaceChildren(...cards.map(card => tradingCard(card, openCard)));
    status.textContent = cards.length ? `${cards.length} cards on page ${requestedPage}. Select a card to see its details.`
      : requestedPage > 1 ? "No more cards. Go back to the previous page." : "No cards found. Try another name or set.";
    next.disabled = !hasNext;

  } catch (error) {

    if (controller !== request || error.name === "AbortError") return;
    console.error("Card search failed:", error);
    status.textContent = "Could not load cards. Please try again.";
    retry.hidden = false;

  } finally {

    if (controller === request) {

      previous.disabled = requestedPage === 1;
      grid.setAttribute("aria-busy", "false");

    }

  }

}

// Restart at page one whenever a search or set filter changes.
function startSearch() {

  clearTimeout(timer);
  page = 1;
  loadCards();

}

// Open the selected card, keeping late responses out of a closed dialog.
async function openCard(card) {

  selectedCard = card;
  const request = ++detailRequest;
  detailTitle.textContent = card.name;
  detailStatus.textContent = "Loading card details…";
  detailContent.replaceChildren();
  detailRetry.hidden = true;
  if (!dialog.open) dialog.showModal();

  try {

    const data = await getCard(card.id);
    if (request !== detailRequest || !dialog.open) return;
    // Keep the list image if the full card response does not include one.
    const fullCard = { ...data, image: data.image || card.image };
    detailContent.append(cardDetails(fullCard));
    const remembered = rememberCard(recentCards, fullCard);
    recentCards = remembered.cards;
    renderRecentCards(remembered.saved ? "" : "Recently viewed cards are available for this visit; browser storage is unavailable.");
    detailStatus.textContent = "";

  } catch (error) {

    if (request !== detailRequest || !dialog.open) return;
    console.error("Card detail loading failed:", error);
    detailStatus.textContent = "Could not load this card's details.";
    detailRetry.hidden = false;

  }

}

// Search as the user types, with a small pause between API requests.
query.addEventListener("input", () => {

  controller?.abort();
  controller = null;
  previous.disabled = true;
  next.disabled = true;
  clearTimeout(timer);
  timer = setTimeout(startSearch, 350);

});

// Submit immediately when Search or Enter is pressed.
form.addEventListener("submit", event => {

  event.preventDefault();
  startSearch();

});

// Clear both filters before loading the first page again.
form.addEventListener("reset", event => {

  event.preventDefault();
  query.value = "";
  setSelect.value = "";
  startSearch();

});

setSelect.addEventListener("change", startSearch);
retry.addEventListener("click", loadCards);
setRetry.addEventListener("click", loadSets);
detailRetry.addEventListener("click", () => openCard(selectedCard));
dialog.addEventListener("close", () => { detailRequest += 1; });

// Move through results and bring the result heading back into view.
for (const [button, direction] of [[previous, -1], [next, 1]]) {

  button.addEventListener("click", () => {

    clearTimeout(timer);
    page += direction;
    loadCards();
    status.scrollIntoView({ block: "start", behavior: "instant" });

  });

}

loadSets();
loadCards();
