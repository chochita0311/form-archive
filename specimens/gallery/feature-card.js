for (const card of document.querySelectorAll("button.feature")) {
  let hovering = false;
  function display() {
    card.toggleAttribute("data-active", hovering || card.getAttribute("aria-pressed") === "true");
  }
  card.addEventListener("pointerenter", event => {
    hovering = event.pointerType === "mouse";
    display();
  });
  card.addEventListener("pointerleave", () => { hovering = false; display(); });
  card.addEventListener("click", () => {
    card.setAttribute("aria-pressed", String(card.getAttribute("aria-pressed") !== "true"));
    display();
  });
}
