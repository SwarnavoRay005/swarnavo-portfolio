(() => {
  const root = document.documentElement;
  const button = document.querySelector(".theme-toggle");
  if (!button) return;

  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  // A saved or chosen theme lives in data-theme; otherwise the system setting decides
  const isDark = () =>
    root.dataset.theme ? root.dataset.theme === "dark" : systemDark.matches;
  const sync = () => button.setAttribute("aria-pressed", String(isDark()));

  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch (error) {
      /* private mode or blocked storage: the choice just lasts until reload */
    }
    sync();
  });

  // If the visitor never chose, follow the system when it changes
  systemDark.addEventListener("change", sync);
  sync();
})();
