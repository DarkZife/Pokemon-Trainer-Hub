import { fetchPokemon, formatName } from "../utils/pokemon-data.js";
import { prefersShiny } from "../utils/storage.js";
import { artworkOptions, getDetailsResource } from "../utils/pokemon-details-data.js";
import { element, actionButton, typeBadge, section, loadSection } from "../components/pokemon-details-ui.js";
import { renderMeasurements, renderDescription, renderEvolution } from "../components/pokemon-details-info.js";
import { renderBattle } from "../components/pokemon-details-battle.js";

// Keep Pokémon details inside the screen and return to the selected card when closed.
export function initializePokemonDetails(onRestore) {

  const details = document.querySelector("#pokemon-details");
  const title = document.querySelector("#pokemon-details-title");
  const status = document.querySelector("#details-status");
  const content = document.querySelector("#details-content");
  const artwork = document.querySelector("#details-artwork");
  const typeContainer = document.querySelector("#details-types");
  const variants = document.querySelector("#details-variants");
  const normalButton = document.querySelector("#show-normal");
  const shinyButton = document.querySelector("#show-shiny");
  const backButton = document.querySelector("#close-details");
  const previousButton = document.querySelector("#previous-pokemon");
  const nextButton = document.querySelector("#next-pokemon");

  let previousView = null;
  let requestNumber = 0;
  let currentPokemon = null;
  let options = null;
  let shiny = false;
  let speciesList = [];
  let selectedId = null;

  // Keep both arrows in National Pokédex order and stop at the ends of the list.
  function updateNavigation() {

    const index = speciesList.findIndex(species => species.id === selectedId);

    for (const [button, offset, label] of [[previousButton, -1, "Previous"], [nextButton, 1, "Next"]]) {

      const neighbor = index < 0 ? null : speciesList[index + offset];
      button.disabled = !neighbor;
      const description = neighbor
        ? `${label}: #${String(neighbor.id).padStart(4, "0")} ${formatName(neighbor.name)}`
        : `${label} Pokémon`;
      button.setAttribute("aria-label", description);
      button.title = description;

    }

  }

  // Reuse the species already loaded by the Pokédex instead of making another request.
  function setSpecies(species) {

    speciesList = [...new Map(species.map(entry => [entry.id, entry])).values()]
      .sort((a, b) => a.id - b.id);
    updateNavigation();

  }

  // Move between neighboring species in National Pokédex order.
  function navigatePokemon(offset) {

    const index = speciesList.findIndex(species => species.id === selectedId);
    const neighbor = index < 0 ? null : speciesList[index + offset];

    if (neighbor) openDetails(neighbor.id);

  }

  // Replace artwork so a late image event cannot affect a newer selection.
  function showArtwork() {

    if (!currentPokemon || !options) return;

    const choice = options;

    if (!choice.shiny) shiny = false;

    const url = shiny ? choice.shiny : choice.normal;
    variants.hidden = !choice.normal || !choice.shiny;
    normalButton.setAttribute("aria-pressed", String(!shiny));
    shinyButton.setAttribute("aria-pressed", String(shiny));

    artwork.replaceChildren();

    if (!url) {

      artwork.append(element("p", "", "Artwork unavailable."));
      return;

    }

    const image = element("img", "details-image");
    image.alt = `${shiny ? "Shiny " : ""}${formatName(currentPokemon.name)}`;
    image.width = 300;
    image.height = 300;
    image.decoding = "async";

    // Leave a useful retry action if the artwork fails to download.
    image.addEventListener("error", () => {

      if (!image.isConnected) return;

      const message = element("p", "", "Artwork could not load.");
      message.setAttribute("role", "status");
      artwork.replaceChildren(message, actionButton("Retry image", showArtwork));

    }, { once: true });

    artwork.append(image);
    image.src = url;

  }

  // Create accessible Info/Battle tabs and load battle resources only when needed.
  function buildTabs(pokemon, isCurrent) {

    const tabs = element("div", "details-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Pokémon information");
    const panels = [];
    const buttons = [];
    let battleLoaded = false;

    for (const [index, name] of ["Info", "Battle"].entries()) {

      const key = name.toLowerCase();
      const panel = element("section", "details-tab-panel");
      panel.id = `details-panel-${key}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", `details-tab-${key}`);
      panel.tabIndex = 0;
      panel.hidden = index !== 0;
      const button = actionButton(name, () => activate(index), "details-tab");
      button.id = `details-tab-${key}`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", panel.id);
      button.setAttribute("aria-selected", String(index === 0));
      button.tabIndex = index === 0 ? 0 : -1;

      // Arrow keys, Home, and End move between tabs without leaving the tab list.
      button.addEventListener("keydown", event => {

        const next = { ArrowLeft: (index + 1) % 2, ArrowRight: (index + 1) % 2, Home: 0, End: 1 }[event.key];

        if (next === undefined) return;

        event.preventDefault();
        activate(next);
        buttons[next].focus();

      });

      buttons.push(button);
      panels.push(panel);
      tabs.append(button);

    }

    content.append(tabs, ...panels);

    // Switch the visible panel and keep keyboard and screen-reader state aligned.
    function activate(index) {

      if (!isCurrent()) return;

      panels.forEach((panel, panelIndex) => {

        panel.hidden = panelIndex !== index;
        buttons[panelIndex].tabIndex = panelIndex === index ? 0 : -1;
        buttons[panelIndex].setAttribute("aria-selected", String(panelIndex === index));

      });

      if (index === 1 && !battleLoaded) {

        battleLoaded = true;
        renderBattle(panels[1], pokemon, isCurrent);

      }

    }

    return panels[0];

  }

  // Load the summary first, then let individual Info sections load or retry separately.
  async function loadDetails(id) {

    const currentRequest = ++requestNumber;
    selectedId = id;
    updateNavigation();

    // Ignore work that belongs to a closed view or a previously selected Pokémon.
    const isCurrent = () => currentRequest === requestNumber && !details.hidden;
    status.textContent = "Loading Pokémon…";
    content.replaceChildren();
    artwork.replaceChildren();
    typeContainer.replaceChildren();
    variants.hidden = true;
    currentPokemon = null;
    options = null;
    shiny = prefersShiny();

    title.textContent = `Pokémon #${String(id).padStart(4, "0")}`;

    try {

      const pokemon = await fetchPokemon(id);

      if (!isCurrent()) return;

      currentPokemon = pokemon;
      title.textContent = `#${String(pokemon.id).padStart(4, "0")} ${formatName(pokemon.name)}`;
      options = artworkOptions(pokemon);
      showArtwork();

      for (const entry of pokemon.types) typeContainer.append(typeBadge(entry.type.name));

      status.textContent = "";
      const info = buildTabs(pokemon, isCurrent);
      const description = section(info, "About this Pokémon");
      renderMeasurements(info, pokemon);
      const evolutionHost = element("div");
      info.append(evolutionHost);

      loadSection(description, async () => {

        const species = await getDetailsResource(pokemon.species.url);

        if (!isCurrent()) return element("div");

        evolutionHost.replaceChildren();
        renderEvolution(evolutionHost, species, openDetails, isCurrent);

        return renderDescription(species);

      }, isCurrent);

    } catch {

      if (!isCurrent()) return;

      status.textContent = "Could not load this Pokémon.";
      content.replaceChildren(actionButton("Try again", () => loadDetails(id)));

    }

  }

  // Open details and save the browsing view as a fallback for returning to the grid.
  function openDetails(id) {

    if (!previousView) {

      const selectors = ["#region-picker", "#region-browser", "#search-view", "#pokemon-search", ".dex-controls", "#pokedex-status", "#pokedex-intro"];
      previousView = {
        scrollY: window.scrollY,
        focusedElement: document.activeElement,
        sections: selectors.map(selector => {

          const node = document.querySelector(selector);

          return { element: node, hidden: node.hidden };

        }),
      };

      for (const saved of previousView.sections) saved.element.hidden = true;

    }

    details.hidden = false;
    backButton.hidden = false;
    loadDetails(id);
    title.focus({ preventScroll: true });
    document.querySelector(".pokedex-heading").scrollIntoView({ behavior: "instant", block: "start" });

  }

  // Return to the current Pokémon's card, falling back to the original view if needed.
  function closeDetails() {

    if (!previousView) return;

    requestNumber += 1;
    details.hidden = true;
    backButton.hidden = true;

    for (const saved of previousView.sections) saved.element.hidden = saved.hidden;

    if (!onRestore(selectedId)) {

      window.scrollTo({ top: previousView.scrollY, behavior: "instant" });
      previousView.focusedElement?.focus({ preventScroll: true });

    }
    previousView = null;

  }

  backButton.addEventListener("click", closeDetails);
  previousButton.addEventListener("click", () => navigatePokemon(-1));
  nextButton.addEventListener("click", () => navigatePokemon(1));

  // Change artwork locally without another API request.
  normalButton.addEventListener("click", () => {

    shiny = false;
    showArtwork();

  });

  shinyButton.addEventListener("click", () => {

    shiny = true;
    showArtwork();

  });

  // Close details with Escape without also closing the search view underneath it.
  document.addEventListener("keydown", event => {

    if (event.key !== "Escape" || details.hidden) return;

    event.preventDefault();
    closeDetails();

  });

  return { open: openDetails, setSpecies };

}
