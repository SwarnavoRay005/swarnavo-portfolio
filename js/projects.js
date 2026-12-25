import { loadProjects, renderProjects } from "./render.js";

const $ = (selector) => document.querySelector(selector);

const grid = $("#project-grid");
const status = $("#project-status");
const tools = $("#project-tools");
const filterBar = $("#project-filters");
const searchInput = $("#project-search");
const countLine = $("#project-count");
const emptyState = $("#project-empty");
const clearButton = $("#project-clear");

const ALL = "All";
const state = { category: ALL, query: "" };
let entries = []; // each project plus a list of searchable words

/* "React.js" becomes ["react", "js"]. Accents are stripped so "café" matches "cafe". */
const toWords = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/* A project matches when it is in the chosen category AND every typed word
   is the start of a word somewhere in its title, summary, tools or categories. */
function matches({ project, index }) {
  const inCategory =
    state.category === ALL ||
    (project.categories || []).includes(state.category);
  if (!inCategory) return false;
  return toWords(state.query).every((typed) =>
    index.some((word) => word.startsWith(typed)),
  );
}

const plural = (n) => `${n} ${n === 1 ? "project" : "projects"}`;

function describe(shown) {
  if (shown === 0) return "No projects found";
  if (shown === entries.length) return `Showing all ${plural(shown)}`;
  return `Showing ${shown} of ${plural(entries.length)}`;
}

/* Re-draw the list for the current filter and search, and tell the visitor what happened */
function update() {
  const visible = entries.filter(matches).map((entry) => entry.project);
  renderProjects(visible, grid);

  emptyState.hidden = visible.length > 0;
  countLine.textContent = describe(visible.length); // announced politely by screen readers

  filterBar.querySelectorAll("button").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.category === state.category),
    );
  });
}

function buildFilters(projects) {
  const categories = [
    ALL,
    ...new Set(projects.flatMap((project) => project.categories || [])),
  ];
  const buttons = categories.map((name) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter";
    button.dataset.category = name;
    button.textContent = name;
    return button;
  });
  filterBar.replaceChildren(...buttons);
}

function showError() {
  grid.setAttribute("aria-busy", "false");
  if (!status) return;
  status.textContent = "The projects couldn't be loaded. You can see them on ";
  const link = document.createElement("a");
  link.href = "https://github.com/SwarnavoRay005";
  link.textContent = "my GitHub profile";
  status.append(link, ".");
  status.hidden = false;
}

function setupControls(projects) {
  buildFilters(projects);

  filterBar.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    state.category = button.dataset.category;
    update();
  });

  // Wait for a short pause in typing before searching
  let timer;
  searchInput.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.query = searchInput.value.trim();
      update();
    }, 150);
  });

  clearButton.addEventListener("click", () => {
    state.category = ALL;
    state.query = "";
    searchInput.value = "";
    update();
    searchInput.focus();
  });

  tools.hidden = false;
}

async function init() {
  if (!grid) return;

  let projects;
  try {
    projects = await loadProjects();
    if (!projects.length) throw new Error("The project list is empty");
  } catch (error) {
    console.error(error);
    showError();
    return;
  }

  if (status) status.hidden = true;
  entries = projects.map((project) => ({
    project,
    index: toWords(
      [
        project.title,
        project.summary,
        ...(project.tags || []),
        ...(project.categories || []),
      ].join(" "),
    ),
  }));

  const hasControls = [
    tools,
    filterBar,
    searchInput,
    countLine,
    emptyState,
    clearButton,
  ].every(Boolean);
  if (!hasControls) {
    renderProjects(projects, grid); // controls missing from the HTML: just show everything
    return;
  }

  setupControls(projects);
  update();
}

init();
