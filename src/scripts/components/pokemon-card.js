import { fetchPokemon, formatName } from "../utils/pokemon-data.js";

// Names and numbers are already in the region index. Artwork fills in separately.
const artworkObserver = new IntersectionObserver(entries => {

  for (const entry of entries) {

    if (entry.isIntersecting) {

      artworkObserver.unobserve(entry.target);
      loadArtwork(entry.target);

    }

  }

}, { rootMargin: "400px 0px" });

// Get the artwork for a visible card and show a retry button if it fails.
async function loadArtwork(artwork) {

  artwork.setAttribute("aria-busy", "true");
  artwork.textContent = "Loading image…";

  // Show a button to try loading this card image again.
  const showRetry = () => {

    if (!artwork.isConnected) return;
    artwork.setAttribute("aria-busy", "false");

    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "artwork-retry";
    retry.textContent = "Retry image";
    retry.setAttribute("aria-label", `Retry image for ${artwork.dataset.name}`);

    // Try loading this image again when the button is clicked.
    retry.addEventListener("click", () => loadArtwork(artwork));
    artwork.replaceChildren(retry);

  };

  try {

    const pokemon = await fetchPokemon(Number(artwork.dataset.id));

    if (!artwork.isConnected) return;

    const url = pokemon.sprites.other?.["official-artwork"]?.front_default
      || pokemon.sprites.front_default;

    if (!url) {

      artwork.textContent = "Image unavailable";
      artwork.setAttribute("aria-busy", "false");

      return;

    }

    const image = document.createElement("img");
    image.alt = "";
    image.width = 120;
    image.height = 120;
    image.decoding = "async";

    // Show the image once it finishes loading.
    image.addEventListener("load", () => {

      if (!artwork.isConnected) return;
      artwork.replaceChildren(image);
      artwork.setAttribute("aria-busy", "false");

    }, { once: true });
    image.addEventListener("error", showRetry, { once: true });
    image.src = url;

  } catch {

    showRetry();

  }

}

// Show the name and number right away while the image loads separately.
export function createPokemonCard(pokemon) {

  const card = document.createElement("li");
  card.className = "pokemon-card";
  card.id = `pokemon-${pokemon.id}`;
  card.tabIndex = -1;

  const artwork = document.createElement("div");
  artwork.className = "pokemon-artwork";
  artwork.dataset.id = pokemon.id;
  artwork.dataset.name = formatName(pokemon.name);
  artwork.textContent = "Loading image…";

  const number = document.createElement("p");
  number.className = "pokemon-number";
  number.textContent = `#${String(pokemon.id).padStart(4, "0")}`;

  const name = document.createElement("h3");
  name.className = "pokemon-name";
  name.textContent = formatName(pokemon.name);

  // Make the whole card clickable with a keyboard-accessible button.
  const detailsButton = document.createElement("button");
  detailsButton.type = "button";
  detailsButton.className = "pokemon-card-open";
  detailsButton.dataset.detailsId = pokemon.id;
  detailsButton.setAttribute(
    "aria-label",
    `View details for ${formatName(pokemon.name)}`
  );

  card.append(artwork, number, name, detailsButton);

  return card;

}

// Start watching the images in a newly added region.
export function watchArtwork(section) {

  for (const artwork of section.querySelectorAll(".pokemon-artwork")) {

    artworkObserver.observe(artwork);

  }

}

// Stop watching the old grid when switching views.
export function stopWatchingArtwork() {

  artworkObserver.disconnect();

}
