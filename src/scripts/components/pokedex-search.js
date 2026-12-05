import { formatName } from "../utils/pokemon-data.js";
import { createPokemonCard, watchArtwork, stopWatchingArtwork } from "./pokemon-card.js";

// Filter the main screen while keeping the previous region view ready to return to.
export function initializePokedexSearch(onSelect, onRestore) {

  const searchButton = document.querySelector("#open-search");
  const searchPanel = document.querySelector("#pokemon-search");
  const searchInput = document.querySelector("#pokemon-query");
  const searchView = document.querySelector("#search-view");
  const searchResults = document.querySelector("#search-results");
  const searchStatus = document.querySelector("#search-status");
  const picker = document.querySelector("#region-picker");
  const browser = document.querySelector("#region-browser");
  const pageStatus = document.querySelector("#pokedex-status");
  const controls = document.querySelector(".dex-controls");

  let speciesIndex = [];
  let previousView = null;
  let showingResults = false;

  // Bring back the same region cards and scroll position without rebuilding them.
  function restoreView() {

    stopWatchingArtwork();
    searchView.hidden = true;
    searchResults.replaceChildren();
    picker.hidden = previousView.pickerHidden;
    browser.hidden = previousView.browserHidden;
    pageStatus.hidden = previousView.statusHidden;

    if (!browser.hidden) {

      watchArtwork(browser);

    }

    window.scrollTo({ top: previousView.scrollY, behavior: "instant" });
    onRestore();
    showingResults = false;

  }

  // Clear search and return focus to the magnifying glass.
  function closeSearch() {

    if (!previousView) return;

    restoreView();
    searchInput.value = "";
    searchStatus.textContent = "";
    searchPanel.hidden = true;
    controls.hidden = false;
    searchButton.setAttribute("aria-expanded", "false");
    searchButton.focus({ preventScroll: true });
    previousView = null;

  }

  // Match names as letters are typed and display the matching cards on the screen.
  function searchPokemon() {

    const query = searchInput.value.trim().toLowerCase().replace(/^#/, "");

    if (!query) {

      restoreView();
      return;

    }

    // Save the browsing position before replacing the visible region with results.
    if (!showingResults) {

      previousView.scrollY = window.scrollY;

    }

    stopWatchingArtwork();
    searchResults.replaceChildren();
    picker.hidden = true;
    browser.hidden = true;
    pageStatus.hidden = true;
    searchView.hidden = false;
    showingResults = true;

    // Match an exact number or the beginning of a Pokémon name.
    const matches = speciesIndex.filter(entry => {

      if (/^\d+$/.test(query)) {

        return entry.id === Number(query);

      }

      return formatName(entry.name).toLowerCase().startsWith(query);

    });

    searchStatus.textContent = matches.length
      ? `${matches.length} Pokémon found.`
      : "No Pokémon found. Try another name or number.";

    for (const entry of matches) {

      const card = createPokemonCard(entry);
      card.id = `search-pokemon-${entry.id}`;
      card.removeAttribute("tabindex");

      const button = document.createElement("button");
      button.type = "button";
      button.className = "search-result-link";
      button.textContent = `View in ${entry.regionName}`;
      button.setAttribute("aria-label", `View ${formatName(entry.name)} in ${entry.regionName}`);

      // Leave search and jump to the selected Pokémon in its region.
      button.addEventListener("click", () => {

        closeSearch();
        onSelect(entry.generationId, entry.id);

      });

      card.append(button);
      searchResults.append(card);

    }

    searchView.scrollIntoView({ behavior: "instant", block: "start" });
    watchArtwork(searchResults);

  }

  // Show the search bar while leaving the region view visible until typing starts.
  searchButton.addEventListener("click", () => {

    previousView = {
      pickerHidden: picker.hidden,
      browserHidden: browser.hidden,
      statusHidden: pageStatus.hidden,
      scrollY: window.scrollY,
    };

    searchPanel.hidden = false;
    controls.hidden = true;
    searchButton.setAttribute("aria-expanded", "true");
    searchInput.focus({ preventScroll: true });

  });

  document.querySelector("#close-search").addEventListener("click", closeSearch);
  searchInput.addEventListener("input", searchPokemon);

  // Submit without reloading the page.
  document.querySelector("#pokemon-search-form").addEventListener("submit", event => {

    event.preventDefault();
    searchPokemon();

  });

  // Escape closes search from either the bar or the results.
  document.addEventListener("keydown", event => {

    if (event.key === "Escape" && previousView && !searchPanel.hidden) {

      event.preventDefault();
      closeSearch();

    }

  });

  // Include Pokémon from every region, even ones that have not been opened.
  function setRegions(regions) {

    speciesIndex = regions.flatMap(region => region.species.map(entry => ({
      ...entry, generationId: region.id, regionName: region.name,
    }))).sort((a, b) => a.id - b.id);
    searchButton.disabled = false;

  }

  return {
    setRegions,
    close: closeSearch,

    // Pause neighboring-region scrolling while search is active.
    isOpen: () => previousView !== null,
  };

}
