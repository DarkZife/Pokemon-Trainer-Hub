import "../main.js";

import {
  // Retrieves Pokémon images, types, stats,
  // abilities, height, weight, name, and ID.
  getPokemon,

  // Retrieves descriptions, generation,
  // evolution chain, and legendary or mythical status.
  getPokemonSpecies,
} from "../api/poke-api.js";


// Capitalize the first letter of a name.
function capitalize(value) {

  return value.charAt(0).toUpperCase() + value.slice(1);

}

// Starters shown on the home page
const starters = {
  bulbasaur: {},
  charmander: {},
  squirtle: {},
};

// grabing the div starter-controls so we can display the buttons after data loads
const controls = document.querySelector(".starter-controls");

// Update the selected starter and its details
function renderStarter(name) {

  //Get the selected starter from the staters object, and all of its info.
  const starter = starters[name];

 // Loop through the starter's properties and update the corresponding HTML element with their value
  for (const key of ["name", "types", "description", "height", "weight"]) {

    document.querySelector(`#partner-${key}`).textContent = starter[key];

  }
  //gets the number for the starter pokemon, adds 0 padding to the front to make it a 4 digit number.
  document.querySelector("#partner-number").textContent = `#${String(starter.id).padStart(4, "0")}`;

  //select the starter images element by the id = partner-image, and updating the image source and alt text
  const image = document.querySelector("#partner-image");
  image.src = starter.image;
  image.alt = starter.name;
  image.hidden = false;

  //setting aria pressed to true, for whatever stater pokemon is selected.
  for (const option of controls.querySelectorAll("button")) {

    option.setAttribute("aria-pressed", String(option.dataset.pokemon === name));

  }

}

// Switch starters when a button is clicked
controls.addEventListener("click", (event) => {

  const button = event.target.closest("button[data-pokemon]");

  if (!button) return;
  renderStarter(button.dataset.pokemon);

});

// Add an error event listener to each Pokémon image, to hide failed image, and to add a status message
for (const image of document.querySelectorAll(".hero-pokemon, #partner-image")) {

  image.addEventListener("error", () => {

    image.hidden = true;
    document.querySelector("#starter-status").textContent =
      "Some artwork could not load. You can still explore the starter details.";

  });

}

// Get starter details, descriptions, and images from the API
async function loadStarters() {

  const status = document.querySelector("#starter-status");
  status.textContent = "Loading Pokémon from PokéAPI…";

  try {

    //grabbing an array of the starters names from the startes object.
    const names = Object.keys(starters);
    const pokemonList = await Promise.all(

      // Request the details for each starter.
      names.map((name) => getPokemon(name))
    );

    const speciesList = await Promise.all(

      // Request each starter’s species description.
      pokemonList.map((pokemon) =>
        getPokemonSpecies(pokemon.species.name)
      )
    );

    // Choose the official artwork, or use the regular sprite as a fallback.
    const images = pokemonList.map((pokemon) => {

      const image =
        pokemon.sprites.other?.["official-artwork"]?.front_default
        || pokemon.sprites.front_default;

      if (!image) {

        throw new Error(`No image is available for ${pokemon.name}.`);

      }

      return image;

    });

    // Prepare the descriptions and measurements for display
    names.forEach((name, index) => {

      const pokemon = pokemonList[index];
      const species = speciesList[index];
      const englishEntry = species.flavor_text_entries.find(

        // Use an English description when one is available.
        (entry) => entry.language.name === "en"
      );

      const description = englishEntry
        ? englishEntry.flavor_text.replace(/\s+/g, " ").trim()
        : "No English description is available.";

      Object.assign(starters[name], {
        id: pokemon.id,
        name: capitalize(pokemon.name),
        description,

        // Format the type names for display.
        types: pokemon.types.map((entry) => capitalize(entry.type.name)).join(" / "),
        height: `${(pokemon.height / 10).toFixed(1)} m`,
        weight: `${(pokemon.weight / 10).toFixed(1)} kg`,
        image: images[index],
      });

      const heroImage = document.querySelector(
        `.hero-pokemon.${name}`
      );

      heroImage.src = images[index];
      heroImage.hidden = false;

    });

    renderStarter("bulbasaur");
    document.querySelector(".partner-card").hidden = false;
    controls.hidden = false;
    status.textContent = "";

  } catch (error) {

    status.textContent =
      "Could not load Pokémon. Please refresh to try again.";

    console.error("Starter loading failed:", error);

  }

}

loadStarters();
