import { formatName } from "../utils/pokemon-data.js";
import { calculateMatchups, englishText, getDetailsResource } from "../utils/pokemon-details-data.js";
import { element, section, loadSection, typeBadge } from "./pokemon-details-ui.js";
import { renderMoves } from "./pokemon-details-moves.js";

// Build the Battle tab when it is first selected for this Pokémon.
export function renderBattle(parent, pokemon, isCurrent) {

  parent.append(element("p", "details-note", "Main-series battle data. Type matchups exclude abilities, items, and special battle effects."));
  renderStats(section(parent, "Base stats"), pokemon.stats);
  renderMatchups(section(parent, "Type effectiveness"), pokemon.types, isCurrent);
  renderAbilities(section(parent, "Abilities"), pokemon.abilities, isCurrent);
  renderMoves(section(parent, "Moves"), pokemon, isCurrent);

}

// Display all six base stats as labeled bars with their exact values.
function renderStats(parent, stats) {

  const list = element("dl", "stat-list");
  let total = 0;

  for (const entry of stats) {

    const row = element("div", "stat-row");
    const name = entry.stat.name === "hp" ? "HP" : formatName(entry.stat.name);
    const value = element("dd", "stat-value");
    const bar = element("meter");
    bar.min = 0;
    bar.max = 255;
    bar.value = entry.base_stat;
    bar.setAttribute("aria-label", name);
    value.append(bar, element("span", "", String(entry.base_stat)));
    row.append(element("dt", "", name), value);
    list.append(row);
    total += entry.base_stat;

  }

  parent.append(list, element("p", "stat-total", `Total: ${total}`));

}

// Multiply defensive matchups for both types before grouping the results.
function renderMatchups(parent, pokemonTypes, isCurrent) {

  loadSection(parent, async () => {

    const types = await Promise.all(pokemonTypes.map(entry => getDetailsResource(entry.type.url)));
    const matchups = calculateMatchups(types);
    const wrapper = element("div", "type-effectiveness");
    const defendingTypes = element("div", "defending-types");
    defendingTypes.setAttribute("aria-label", "This Pokémon's types");

    for (const entry of pokemonTypes) defendingTypes.append(typeBadge(entry.type.name));

    const grid = element("div", "matchup-grid");

    for (const [heading, kind, arrow, matches] of [
      ["Resistant to", "resistant", "↓", matchups.filter(entry => entry.multiplier > 0 && entry.multiplier < 1)],
      ["Weak to", "weak", "↑", matchups.filter(entry => entry.multiplier > 1)],
      ["Immune to", "immune", "—", matchups.filter(entry => entry.multiplier === 0)],
    ]) {

      if (kind === "immune" && !matches.length) continue;

      const group = element("div", `matchup-group matchup-${kind}`);
      const marker = element("span", "matchup-marker", arrow);
      marker.setAttribute("aria-hidden", "true");
      const badges = element("div", "type-list");
      group.append(marker, element("h4", "", heading), badges);

      if (!matches.length) badges.append(element("span", "", "None"));

      for (const entry of matches) {

        badges.append(typeBadge(entry.name, ` ×${entry.multiplier}`));

      }

      grid.append(group);

    }

    wrapper.append(defendingTypes, grid);

    return wrapper;

  }, isCurrent);

}

// Show ability names, hidden-ability labels, and English effects.
function renderAbilities(parent, abilities, isCurrent) {

  loadSection(parent, async () => {

    const data = await Promise.all(abilities.map(entry => getDetailsResource(entry.ability.url)));
    const list = element("ul", "ability-list");

    data.forEach((ability, index) => {

      const item = element("li");
      const fallback = englishText(ability.flavor_text_entries, "flavor_text", "No English effect description is available.");
      item.append(
        element("h4", "", `${formatName(ability.name)}${abilities[index].is_hidden ? " · Hidden ability" : ""}`),
        element("p", "", englishText(ability.effect_entries, "short_effect", fallback)),
      );
      list.append(item);

    });

    return list;

  }, isCurrent);

}
