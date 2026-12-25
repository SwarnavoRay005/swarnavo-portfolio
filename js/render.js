const DATA_URL = "data/items.json";
const GRID_SELECTOR = "#project-grid";

/* Fetch the project list and drop any entry that is missing the essentials */
export async function loadProjects(url = DATA_URL) {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`Could not load ${url} (status ${response.status})`);

  const data = await response.json();
  if (!Array.isArray(data))
    throw new Error(`${url} must contain a list of projects`);

  return data.filter((project) => {
    const valid = project && project.title && project.summary && project.image;
    if (!valid)
      console.warn("Skipping a project with missing fields:", project);
    return Boolean(valid);
  });
}

/* sizes matches the card layout in components.css:
   wide screens show the image in about 5/11 of a 1200px container (545px),
   tablets in about 42% of the viewport, phones in the full width */
const IMAGE_SIZES = "(min-width: 1300px) 545px, (min-width: 821px) 42vw, 100vw";

/* "image" in items.json can be a base path (assets/images/rezfit) or a full file name.
   A base path expands to the two WebP sizes made by scripts/optimize-images.mjs. */
function setImage(image, source) {
  if (/\.[a-z0-9]+$/i.test(source)) {
    image.src = source; // a full file name: use it exactly as written
    return;
  }
  image.src = `${source}-1200.webp`;
  image.srcset = `${source}-640.webp 640w, ${source}-1200.webp 1200w`;
  image.sizes = IMAGE_SIZES;
}

/* Turn one project object into a card, using the <template> in index.html.
   textContent is used throughout, so characters like & or < are always shown literally. */
function buildCard(project, template) {
  const item = template.content.firstElementChild.cloneNode(true);
  if (project.id) item.dataset.id = project.id;

  const image = item.querySelector("img");
  setImage(image, project.image);
  image.alt = project.imageAlt || "";

  item.querySelector("h3").textContent = project.title;
  item.querySelector(".card-summary").textContent = project.summary;

  const chips = item.querySelector(".chips");
  (project.tags || []).forEach((tag) => {
    const chip = document.createElement("li");
    chip.textContent = tag;
    chips.append(chip);
  });

  const links = item.querySelector(".card-links");
  (project.links || []).forEach((link) => {
    const anchor = document.createElement("a");
    anchor.className = "link-quiet";
    anchor.href = link.href;
    anchor.append(link.label);

    // Hidden text so a list of links reads "Source code: RezFit", not "Source code" four times
    const hidden = document.createElement("span");
    hidden.className = "visually-hidden";
    hidden.textContent = `: ${project.shortName || project.title}`;
    anchor.append(hidden);

    if (link.external !== false) {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    links.append(anchor);
  });

  return item;
}

/* Draw a list of projects into the grid. Exported so tomorrow's filters can reuse it. */
export function renderProjects(
  projects,
  grid = document.querySelector(GRID_SELECTOR),
) {
  const template = document.querySelector("#project-template");
  if (!grid || !template) return;

  const fragment = document.createDocumentFragment();
  projects.forEach((project) => fragment.append(buildCard(project, template)));

  grid.replaceChildren(fragment);
  grid.setAttribute("aria-busy", "false");

  // Tell the animation code that new content exists (see motion.js)
  document.dispatchEvent(
    new CustomEvent("content:rendered", { detail: { container: grid } }),
  );
}
