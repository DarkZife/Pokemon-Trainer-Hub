import "../main.js";
import { getRegions } from "../utils/pokemon-data.js";
import { createPokemonCard, watchArtwork, stopWatchingArtwork, refreshArtwork } from "../components/pokemon-card.js";
import { prefersShiny, saveArtworkPreference } from "../utils/storage.js";
import { initializePokedexSearch } from "../components/pokedex-search.js";
import { initializePokemonDetails } from "./pokemon-details.js";

// Page controls and the regions currently on screen
const picker = document.querySelector("#region-picker");
const browser = document.querySelector("#region-browser");
const regionsContainer = document.querySelector("#pokedex-regions");
const status = document.querySelector("#pokedex-status");
const intro = document.querySelector("#pokedex-intro");
const previousButton = document.querySelector("#previous-region");
const nextButton = document.querySelector("#next-region");
const regionsButton = document.querySelector("#show-regions");
const retryButton = document.querySelector("#retry-regions");
const shinyButton = document.querySelector("#toggle-shiny");

function updateArtworkToggle() {
  const shiny = prefersShiny();
  shinyButton.textContent = shiny ? "Shiny" : "Normal";
  shinyButton.setAttribute("aria-pressed", String(shiny));
  shinyButton.title = `Switch to ${shiny ? "normal" : "shiny"} artwork`;
}

updateArtworkToggle();
shinyButton.addEventListener("click", () => {
  const saved = saveArtworkPreference(!prefersShiny());
  updateArtworkToggle();
  refreshArtwork();
  status.textContent = saved
    ? `${prefersShiny() ? "Shiny" : "Normal"} artwork preference saved.`
    : "Artwork changed for this visit. Browser storage is unavailable.";
});

let regionList = [];
let firstRegion = 0;
let lastRegion = 0;

// Keep restoring the scroll position from triggering another region load.
const search = initializePokedexSearch(selectRegion, () => {

  lastScrollY = window.scrollY;

});

// Return to the region and card for the Pokémon currently open in details.
const details = initializePokemonDetails(pokemonId => {

  const region = regionList.find(entry => entry.species.some(pokemon => pokemon.id === pokemonId));

  if (!region) return false;

  selectRegion(region.id, pokemonId);
  regionsContainer.querySelector(`[data-details-id="${pokemonId}"]`)?.focus({ preventScroll: true });

  lastScrollY = window.scrollY;
  return true;

});

// Open details when a Pokémon card is clicked or activated with the keyboard.
document.querySelector(".pokedex-screen").addEventListener("click", event => {

  const button = event.target.closest("button[data-details-id]");

  if (!button) return;

  button.focus({ preventScroll: true });
  details.open(Number(button.dataset.detailsId));

});

// Build the heading, count, and full card grid for one region.
function createRegionSection(region) {

  const section = document.createElement("section");
  section.className = "pokedex-region";
  section.id = `region-${region.id}`;
  section.setAttribute("aria-labelledby", `heading-${region.id}`);

  const heading = document.createElement("div");
  heading.className = "region-heading";

  const title = document.createElement("h2");
  title.id = `heading-${region.id}`;
  title.tabIndex = -1;
  title.textContent = region.name;

  const count = document.createElement("p");
  count.className = "region-count";
  count.textContent = `${region.species.length} Pokémon`;
  heading.append(title, count);

  const grid = document.createElement("ul");
  grid.className = "pokemon-grid";
  grid.append(...region.species.map(createPokemonCard));
  section.append(heading, grid);

  return section;

}

// Opening screen: one stacked box for each generation's main region.
function renderPicker() {

  picker.replaceChildren();

  for (const region of regionList) {

    const button = document.createElement("button");
    button.type = "button";
    button.className = "region-choice";
    button.dataset.region = region.id;

    const title = document.createElement("span");
    title.className = "region-choice-name";
    title.textContent = region.name;

    const range = document.createElement("span");
    range.className = "region-choice-range";
    range.textContent = `Generation ${region.id} · #${String(region.species[0].id).padStart(4, "0")}–#${String(region.species.at(-1).id).padStart(4, "0")}`;

    const count = document.createElement("span");
    count.className = "region-count";
    count.textContent = `${region.species.length} Pokémon`;
    button.append(title, range, count);

    // Open this region when its box is clicked.
    button.addEventListener("click", () => selectRegion(region.id));
    picker.append(button);

  }

}

// Show which regions can be added above and below the current grid.
function updateBoundaries() {

  for (const [button, direction, index] of [
    [previousButton, "previous", firstRegion - 1],
    [nextButton, "next", lastRegion + 1],
  ]) {

    const region = regionList[index];
    button.hidden = !region;

    if (region) button.textContent = `Show ${direction} region: ${region.name}`;

  }

}

// Return to the stacked region choices.
function showRegions() {

  stopWatchingArtwork();
  browser.hidden = true;
  picker.hidden = false;
  regionsButton.hidden = true;
  status.textContent = "";
  intro.textContent = "Choose a region to start exploring.";

  const selected = picker.querySelector(`[data-region="${regionList[firstRegion]?.id}"]`);
  selected?.focus({ preventScroll: true });
  picker.scrollIntoView({ behavior: "instant", block: "start" });
  lastScrollY = window.scrollY;

}

// Open the selected region, or jump to a Pokémon from search.
function selectRegion(id, pokemonId = null) {

  if (search.isOpen()) search.close();

  // Find the selected region in the region list.
  const index = regionList.findIndex(region => region.id === id);

  if (index < 0) return;
  stopWatchingArtwork();

  const region = regionList[index];
  firstRegion = index;
  lastRegion = index;
  picker.hidden = true;
  browser.hidden = false;
  regionsButton.hidden = false;
  intro.textContent = "Scroll up or down to explore neighboring regions.";

  const section = createRegionSection(region);
  regionsContainer.replaceChildren(section);
  updateBoundaries();
  status.textContent = `${region.name} · ${region.species.length} Pokémon`;

  const target = document.getElementById(pokemonId ? `pokemon-${pokemonId}` : `heading-${id}`);
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: "instant", block: "start" });
  lastScrollY = window.scrollY;
  watchArtwork(section);

}

// Insert neighboring grids immediately; preserve the current position when adding above.
function loadNeighbor(direction) {

  if (search.isOpen() || browser.hidden || !regionsContainer.children.length) return;

  const index = direction === "previous" ? firstRegion - 1 : lastRegion + 1;
  const region = regionList[index];

  if (!region) return;

  const section = createRegionSection(region);
  const anchor = regionsContainer.firstElementChild;
  const previousTop = anchor.getBoundingClientRect().top;

  if (direction === "previous") {

    regionsContainer.prepend(section);
    firstRegion = index;

  } else {

    regionsContainer.append(section);
    lastRegion = index;

  }
  updateBoundaries();
  status.textContent = `${region.name} · ${region.species.length} Pokémon`;

  if (direction === "previous") {

    window.scrollBy({ top: anchor.getBoundingClientRect().top - previousTop, behavior: "instant" });

  }
  lastScrollY = window.scrollY;
  watchArtwork(section);

}

// Add the neighboring region when scrolling near either end of the grid.
let lastScrollY = window.scrollY;
let scrollScheduled = false;

// Check for another region when the page scrolls.
window.addEventListener("scroll", () => {

  if (scrollScheduled) return;
  scrollScheduled = true;

  // Check the scroll position once per frame.
  requestAnimationFrame(() => {

    scrollScheduled = false;
    const currentY = window.scrollY;
    const direction = currentY < lastScrollY ? "previous" : "next";
    const moved = currentY !== lastScrollY;
    lastScrollY = currentY;

    if (!moved || browser.hidden || search.isOpen()) return;

    const button = direction === "previous" ? previousButton : nextButton;
    const bounds = button.getBoundingClientRect();

    if (!button.hidden && bounds.top < window.innerHeight + 600 && bounds.bottom > -600) {

      loadNeighbor(direction);

    }

  });

}, { passive: true });

// Add the previous region above the current grid.
previousButton.addEventListener("click", () => loadNeighbor("previous"));

// Add the next region below the current grid.
nextButton.addEventListener("click", () => loadNeighbor("next"));
regionsButton.addEventListener("click", showRegions);
retryButton.addEventListener("click", loadRegionIndex);

// Load the region choices and give search its list of Pokémon.
async function loadRegionIndex() {

  retryButton.hidden = true;
  status.textContent = "Loading regions…";

  try {

    regionList = await getRegions();
    details.setSpecies(regionList.flatMap(region => region.species));
    search.setRegions(regionList);
    renderPicker();
    status.textContent = "";

  } catch (error) {

    status.textContent = "Could not load the region list. Please try again.";
    retryButton.hidden = false;
    console.error("Region index failed:", error);

  }

}

loadRegionIndex();
