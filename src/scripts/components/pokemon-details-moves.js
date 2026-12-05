import { formatName } from "../utils/pokemon-data.js";
import { getDetailsResource } from "../utils/pokemon-details-data.js";
import { element, actionButton } from "./pokemon-details-ui.js";

// Browse moves from one game version at a time, loading their details in small groups.
export function renderMoves(parent, pokemon, isCurrent) {

  const versions = new Map();

  for (const entry of pokemon.moves) {

    for (const detail of entry.version_group_details) {

      versions.set(detail.version_group.name, detail.version_group);

    }

  }

  if (!versions.size) {

    parent.append(element("p", "", "No move information is available."));
    return;

  }

  const label = element("label", "move-filter", "Game version ");
  const select = element("select");
  label.append(select);
  const orderedVersions = [...versions.values()].sort((a, b) => resourceId(b.url) - resourceId(a.url));

  for (const version of orderedVersions) {

    const option = element("option", "", formatName(version.name));
    option.value = version.name;
    select.append(option);

  }

  const scroll = element("div", "moves-table-wrap");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Pokémon moves table");
  const table = element("table", "moves-table");
  table.append(element("caption", "", "Move power, accuracy, PP, and how the move is learned"));
  const head = element("thead");
  const row = element("tr");

  for (const heading of ["Move", "Type", "Category", "Power", "Accuracy", "PP", "Learned by"]) {

    const cell = element("th", "", heading);
    cell.scope = "col";
    row.append(cell);

  }

  head.append(row);
  const rows = element("tbody");
  table.append(head, rows);
  scroll.append(table);
  const status = element("p", "details-note");
  status.setAttribute("role", "status");
  const more = actionButton("Load more moves", loadBatch);
  parent.append(label, element("p", "details-note", "Main-series moves. — means no fixed value is supplied. Availability varies by game."), scroll, status, more);

  let moves = [];
  let nextIndex = 0;
  let revision = 0;
  let busy = false;

  // Read the numeric ID so versions have a stable newest-first order.
  function resourceId(url) {

    return Number(url.split("/").filter(Boolean).at(-1));

  }

  // Reset the table when a different game's move list is selected.
  function changeVersion() {

    revision += 1;
    busy = false;
    nextIndex = 0;
    rows.replaceChildren();
    moves = pokemon.moves.map(entry => ({
      ...entry,
      methods: entry.version_group_details.filter(detail => detail.version_group.name === select.value),
    })).filter(entry => entry.methods.length).sort((a, b) => a.move.name.localeCompare(b.move.name));
    more.hidden = false;
    loadBatch();

  }

  // Append a complete batch only after it loads; failed batches can be retried.
  async function loadBatch() {

    if (busy || !isCurrent()) return;

    const currentRevision = revision;
    const batch = moves.slice(nextIndex, nextIndex + 12);
    busy = true;
    more.disabled = true;
    status.textContent = "Loading moves…";

    try {

      const data = await Promise.all(batch.map(entry => getDetailsResource(entry.move.url)));

      if (!isCurrent() || revision !== currentRevision) return;

      data.forEach((move, index) => {

        const row = element("tr");
        const methods = [...new Set(batch[index].methods.map(detail => {

          const method = formatName(detail.move_learn_method.name);

          return detail.move_learn_method.name === "level-up"
            ? `${method} (${detail.level_learned_at})` : method;

        }))].join(", ");

        for (const value of [formatName(move.name), formatName(move.type.name), formatName(move.damage_class.name),
          move.power ?? "—", move.accuracy == null ? "—" : `${move.accuracy}%`, move.pp ?? "—", methods]) {

          row.append(element("td", "", String(value)));

        }

        rows.append(row);

      });

      nextIndex += batch.length;
      status.textContent = `${nextIndex} of ${moves.length} moves shown.`;
      more.textContent = "Load more moves";
      more.hidden = nextIndex >= moves.length;

    } catch {

      if (!isCurrent() || revision !== currentRevision) return;

      status.textContent = "Could not load these moves. Try again.";
      more.textContent = "Retry moves";

    } finally {

      if (isCurrent() && revision === currentRevision) {

        busy = false;
        more.disabled = false;

      }

    }

  }

  select.addEventListener("change", changeVersion);
  changeVersion();

}
