// The first four also appear on the home page.
export const liveDesigns = [
  ["Tidal Loop", "sculpture"],
  ["Collection", "collection"],
  ["Slide to Confirm", "slide-to-confirm"],
  ["Select", "select"],
  ["Symbiote", "symbiote"],
  ["Tabs", "tabs"],
  ["Connections", "interactions"],
  ["Status", "states"],
  ["Brightness slider", "slider"],
  ["Action Button", "action-button"],
  ["Pricing", "pricing"],
  ["Switch", "switch"],
  ["Button", "button"],
  ["Team access", "access"],
  ["Poster brief", "brief"],
  ["Render report", "report"],
  ["Popover", "popover"],
  ["Artwork format", "format"],
  ["Badge", "badge"],
  ["Checkbox", "checkbox"],
  ["Button Group", "button-group"],
  ["Dropdown Menu", "dropdown-menu"],
  ["Project intake", "intake"],
  ["Search", "search"],
  ["Checklist", "checklist"],
  ["Menu", "menu"],
  ["Accordion", "accordion"],
  ["Input", "input"],
  ["Print edition", "edition"],
  ["Dialog", "dialog"],
  ["Toast", "toast"],
  ["Date Reel", "date-reel"],
  ["Sweep", "sweep"],
];

export function addLiveDesigns(grid) {
  const tiles = [];
  for (const [title, slug] of liveDesigns.slice(0, 4)) {
    const tile = document.createElement("article");
    tile.id = "design-" + slug;
    tile.tabIndex = -1;
    tile.className = "design-tile interactive-tile";
    const host = document.createElement("div");
    host.className = "live-demo";
    const footer = document.createElement("div");
    footer.className = "caption";
    const caption = document.createElement("span");
    caption.textContent = title;
    footer.append(caption);
    tile.append(host, footer);
    grid.append(tile);
    tiles.push({ slug, host, caption });
  }
  // Keep React and WebGL out of the home page's initial render.
  const near = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    near.disconnect();
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = "/interactive/components.css?v=381";
    const ready = new Promise((resolve, reject) => {
      sheet.onload = resolve;
      sheet.onerror = reject;
    });
    document.head.append(sheet);
    Promise.all([import("./components.js?v=387"), ready])
      .then(([{ mount }]) => mount(tiles))
      .catch(error => {
        console.error(error);
        for (const { host } of tiles) host.textContent = "Couldn’t load this design. Refresh to try again.";
      });
  }, {rootMargin:"800px 0px"});
  near.observe(grid);
}
