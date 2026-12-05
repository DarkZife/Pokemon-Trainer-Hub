import { formatName } from "../utils/pokemon-data.js";
import typeIcons from "../../assets/types.png?url";

// Match the types to their positions in our image, reading each row left to right.
const typeOrder = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic", "bug",
  "rock", "ghost", "dragon", "dark", "steel", "fairy",
];

// The circles have a little uneven spacing, so use their centers in the PNG.
const columnCenters = [154, 448, 741, 1034, 1327, 1620];
const rowCenters = [163, 459, 750];
const iconCropSize = 260;

// Build a small DOM element without putting API text into HTML strings.
export function element(tag, className = "", text = "") {

  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;

  return node;

}

// Create a labeled button with a single action.
export function actionButton(label, action, className = "details-action") {

  const button = element("button", className, label);
  button.type = "button";
  button.addEventListener("click", action);

  return button;

}

// Pair a local type symbol with a readable name and optional damage multiplier.
export function typeBadge(name, suffix = "") {

  const badge = element("span", "type-badge");
  badge.dataset.type = name;
  const icon = element("span", "type-icon");
  icon.setAttribute("aria-hidden", "true");
  const index = typeOrder.indexOf(name);

  if (index !== -1) {

    // Crop inside the original white outline so CSS can draw one clean border.
    const x = columnCenters[index % 6] - iconCropSize / 2;
    const y = rowCenters[Math.floor(index / 6)] - iconCropSize / 2;
    icon.style.backgroundImage = `url("${typeIcons}")`;
    icon.style.backgroundSize = `${1774 / iconCropSize * 100}% ${887 / iconCropSize * 100}%`;
    icon.style.backgroundPosition = `${x / (1774 - iconCropSize) * 100}% ${y / (887 - iconCropSize) * 100}%`;

  }

  badge.append(icon, element("span", "type-name", formatName(name)));

  if (suffix) badge.append(element("span", "type-multiplier", suffix.trim()));

  return badge;

}

// Build a section that can load or retry independently of the other details.
export function section(parent, heading) {

  const wrapper = element("section", "details-section");
  const body = element("div", "details-section-body");
  wrapper.append(element("h3", "", heading), body);
  parent.append(wrapper);

  return body;

}

// Keep loading and error messages local to the section that needs them.
export function loadSection(container, load, isCurrent) {

  async function run() {

    if (!isCurrent()) return;

    const status = element("p", "", "Loading…");
    status.setAttribute("role", "status");
    container.replaceChildren(status);
    container.setAttribute("aria-busy", "true");

    try {

      const result = await load();

      if (!isCurrent()) return;

      container.replaceChildren(result);

    } catch {

      if (!isCurrent()) return;

      status.textContent = "This section could not load. Please try again.";
      container.replaceChildren(status, actionButton("Try again", run));

    } finally {

      if (isCurrent()) container.setAttribute("aria-busy", "false");

    }

  }

  run();

}
