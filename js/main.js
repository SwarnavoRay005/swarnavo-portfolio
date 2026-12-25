(() => {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector("#primary-nav");
  if (!toggle || !nav) return;

  // Matches the 640px breakpoint in layout.css
  const mobile = window.matchMedia("(max-width: 640px)");

  function setMenu(open, { returnFocus = false } = {}) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    if (!open && returnFocus) toggle.focus();
  }

  const isOpen = () => nav.classList.contains("is-open");

  // 1. Button toggles the menu
  toggle.addEventListener("click", () => setMenu(!isOpen()));

  // 2. Tapping a link closes it (the page then jumps to the section)
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });

  // 3. Escape closes it and puts focus back on the button
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) setMenu(false, { returnFocus: true });
  });

  // 4. Tapping anywhere outside the header closes it
  document.addEventListener("click", (e) => {
    if (isOpen() && !e.target.closest(".site-header")) setMenu(false);
  });

  // 5. Resizing or rotating past the breakpoint resets everything
  mobile.addEventListener("change", () => setMenu(false));
})();
