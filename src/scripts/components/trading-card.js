// Create elements with text so API values are never treated as HTML.
export function cardElement(tag, className = "", text = "") {

  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;

}

// Show card artwork, or a readable placeholder when the image is missing.
export function cardArtwork(card, large = false) {

  const wrapper = cardElement("div", "trading-card-art");

  if (!card.image) {

    wrapper.textContent = "Artwork unavailable";
    return wrapper;

  }

  const image = document.createElement("img");
  image.alt = large ? `${card.name} trading card` : "";
  image.loading = large ? "eager" : "lazy";
  image.decoding = "async";
  image.width = 600;
  image.height = 825;
  let usingHighResolution = large;

  // Some cards only have the smaller image, so try that before showing an error.
  image.addEventListener("error", () => {

    if (usingHighResolution) {

      usingHighResolution = false;
      image.src = `${card.image}/low.webp`;
      return;

    }

    wrapper.replaceChildren(cardElement("span", "", "Artwork unavailable"));

  });
  image.src = `${card.image}/${large ? "high" : "low"}.webp`;
  wrapper.append(image);
  return wrapper;

}

// Make the whole card a button that opens its details.
export function tradingCard(card, onOpen) {

  const item = cardElement("li");
  const button = cardElement("button", "trading-card");
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-label", `View ${card.name}, card ${card.id}`);
  button.append(
    cardArtwork(card),
    cardElement("span", "trading-card-name", card.name),
    cardElement("span", "trading-card-number", card.id),
  );
  button.addEventListener("click", () => onOpen(card));
  item.append(button);
  return item;

}

// Show the full card information after its details have loaded.
export function cardDetails(card) {

  const layout = cardElement("div", "card-detail-layout");
  const text = cardElement("div");
  const facts = cardElement("dl", "card-facts");

  for (const [label, value] of [
    ["Set", card.set?.name], ["Card number", card.localId],
    ["Category", card.category], ["Rarity", card.rarity],
    ["Type", card.types?.join(" / ")], ["HP", card.hp],
    ["Stage", card.stage], ["Illustrator", card.illustrator],
  ]) {

    if (value === undefined || value === null || value === "") continue;
    const row = cardElement("div");
    row.append(cardElement("dt", "", label), cardElement("dd", "", String(value)));
    facts.append(row);

  }

  text.append(facts);
  if (card.description) text.append(cardElement("p", "", card.description));
  if (card.effect) text.append(cardElement("p", "", card.effect));

  if (card.attacks?.length) {

    text.append(cardElement("h3", "", "Attacks"));

    for (const attack of card.attacks) {

      text.append(cardElement("h4", "", `${attack.name}${attack.damage !== undefined ? ` · ${attack.damage}` : ""}`));
      if (attack.effect) text.append(cardElement("p", "", attack.effect));

    }

  }

  layout.append(cardArtwork(card, true), text);
  return layout;

}
