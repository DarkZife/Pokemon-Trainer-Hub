import { fetchPokemon, formatName } from "../utils/pokemon-data.js";
import { englishText, getDetailsResource } from "../utils/pokemon-details-data.js";
import { element, actionButton, section, loadSection } from "./pokemon-details-ui.js";

// Show measurements from the Pokémon endpoint while species information loads.
export function renderMeasurements(parent, pokemon) {

  const body = section(parent, "Measurements");
  const facts = element("dl", "details-facts");

  for (const [label, value] of [
    ["Height", `${(pokemon.height / 10).toFixed(1)} m`],
    ["Weight", `${(pokemon.weight / 10).toFixed(1)} kg`],
  ]) {

    const fact = element("div");
    fact.append(element("dt", "", label), element("dd", "", value));
    facts.append(fact);

  }

  body.append(facts);

}

// Describe the species using an English Pokédex entry when available.
export function renderDescription(species) {

  const body = element("div");
  body.append(
    element("h4", "details-category", englishText(species.genera, "genus", "Pokémon")),
    element("p", "", englishText(species.flavor_text_entries, "flavor_text", "No English description is available.")),
    element("p", "details-note", `Introduced in ${formatName(species.generation.name)}.`),
  );

  return body;

}

// Show actual parent-to-child evolution branches, including split evolution families.
export function renderEvolution(parent, species, onSelect, isCurrent) {

  const body = section(parent, "Evolution family");

  if (!species.evolution_chain?.url) {

    body.append(element("p", "", "No evolution information is available."));
    return;

  }

  loadSection(body, async () => {

    const data = await getDetailsResource(species.evolution_chain.url);
    const tree = element("ul", "evolution-tree");
    tree.append(buildBranch(data.chain));

    const wrapper = element("div");
    wrapper.append(element("p", "details-note", "Select a Pokémon to explore its details. Each branch shows what it evolves into."), tree);

    if (!data.chain.evolves_to.length) {

      wrapper.prepend(element("p", "", "This species has no evolutions in its family."));

    }

    return wrapper;

  }, isCurrent);

  // Build one evolution node and group its next stages beside it.
  function buildBranch(node) {

    const id = Number(node.species.url.split("/").filter(Boolean).at(-1));
    const item = element("li");
    const button = actionButton("", () => onSelect(id), "evolution-pokemon");
    const image = element("img");
    image.alt = "";
    image.width = 80;
    image.height = 80;
    image.hidden = true;
    button.append(image, element("span", "", formatName(node.species.name)));

    if (id === species.id) {

      button.setAttribute("aria-current", "true");
      button.disabled = true;

    }

    item.append(button);
    loadEvolutionImage(image, id);

    if (node.evolves_to.length) {

      const children = element("ul");
      children.append(...node.evolves_to.map(buildBranch));
      item.append(children);

    }

    return item;

  }

  // Add artwork without letting an image failure remove an evolution link.
  async function loadEvolutionImage(image, id) {

    try {

      const pokemon = await fetchPokemon(id);

      if (!isCurrent()) return;

      const url = pokemon.sprites.other?.["official-artwork"]?.front_default || pokemon.sprites.front_default;

      if (!url) return;

      image.addEventListener("error", () => { image.hidden = true; });
      image.src = url;
      image.hidden = false;

    } catch {

      image.hidden = true;

    }

  }

}
