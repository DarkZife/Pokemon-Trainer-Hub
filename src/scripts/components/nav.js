// Mobile menu controls
export function initializeNavigation() {

  const toggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#primary-nav");

  if (!toggle || !navigation) return;

  toggle.hidden = false;
  navigation.dataset.collapsible = "true";

  // Close the mobile menu and update its expanded state.
  function closeMenu() {

    toggle.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");

  }

  // Open or close the mobile menu when the toggle is clicked.
  toggle.addEventListener("click", () => {

    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    navigation.classList.toggle("is-open", !isOpen);

  });

  // Close the mobile menu after choosing a link.
  navigation.addEventListener("click", (event) => {

    if (event.target.closest("a")) closeMenu();

  });

  // Close the menu with Escape and return focus to the toggle.
  document.addEventListener("keydown", (event) => {

    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {

      closeMenu();
      toggle.focus();

    }

  });

}
