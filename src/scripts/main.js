import { initializeNavigation } from "./components/nav.js";
import headerHtml from "../../pages/partials/part-header.html?raw";
import footerHtml from "../../pages/partials/part-footer.html?raw";
import { readSavedValue, saveValue } from "./utils/storage.js";

const themeKey = "pokemon-trainer-hub-theme";
let theme = readSavedValue(themeKey, "dark") === "light" ? "light" : "dark";

// Shared header and footer
const headerContainer = document.querySelector("#site-header");
const footerContainer = document.querySelector("#site-footer");

if (headerContainer) {

  const currentPage = headerContainer.dataset.page;
  headerContainer.innerHTML = headerHtml;

  // Highlight the current page in the navigation
  for (const link of headerContainer.querySelectorAll("a[data-page]")) {

    if (link.dataset.page === currentPage) {

      link.setAttribute("aria-current", "page");

    }

  }

}

if (footerContainer) {

  footerContainer.innerHTML = footerHtml;

}

// Start the mobile menu after the header loads
initializeNavigation();

const themeToggle = document.querySelector("#theme-toggle");
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  if (!themeToggle) return;
  themeToggle.textContent = theme === "dark" ? "Dark" : "Light";
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeToggle.title = `Switch to ${theme === "dark" ? "light" : "dark"} theme`;
}
applyTheme();
themeToggle?.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  applyTheme();
  if (!saveValue(themeKey, theme)) themeToggle.title = "Theme changed for this visit; browser storage is unavailable.";
});
