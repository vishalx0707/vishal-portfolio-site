// Case study dialog: the page frosts over and a panel grows out of Alex's
// pixel field in the middle of the screen, then the text comes in line by line.
// Reading a case study must not depend on the decorative animation loading.
let pixelModule;
const loadPixels = () => {
  pixelModule ??= import("/pixel-field.js?v=356").catch(() => null);
  return pixelModule;
};

const FIXED_STEP = 1 / 120;
const PITCH = 6;
const TEXT_AT = 0.42;
const palettes = {
  light: ["#ebecf1", "#ecedf1", "#f3f3f3"],
  dark: ["#04050c", "#03040a", "#000000"],
};

const closeIcon = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>`;

function buildDialog() {
  const modal = document.createElement("div");
  modal.className = "case-modal";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="case-modal-backdrop" data-close></div>
    <div class="case-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="case-modal-title">
      <canvas class="case-modal-field" aria-hidden="true"></canvas>
      <button class="case-modal-close" type="button" aria-label="Close case study" data-close>${closeIcon}</button>
      <div class="case-modal-content"></div>
    </div>`;
  document.body.append(modal);
  return modal;
}

export function setupCaseStudies(grid, projectContext) {
  const root = document.documentElement;
  const page = document.querySelector(".page-frame");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const modal = buildDialog();
  let pixels;
  const warmup = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      warmup.disconnect();
      if (!motion.matches) loadPixels().then(module => { pixels = module; });
    }
  }, { rootMargin: "600px" });
  warmup.observe(grid);
  const dialog = modal.querySelector(".case-modal-dialog");
  const canvas = modal.querySelector("canvas");
  const context = canvas.getContext("2d");
  const content = modal.querySelector(".case-modal-content");
  const closeButton = modal.querySelector(".case-modal-close");
  let field = null;
  let cells = [];
  let gradient = null;
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let accumulator = 0;
  let trigger = null;
  let open = false;

  function fill() {
    const stops = palettes[root.dataset.theme] || palettes.light;
    gradient = context.createLinearGradient(0, 0, 0, height);
    stops.forEach((color, index) => gradient.addColorStop(index / 2, color));
  }

  function layout() {
    const { PixelField, FIELD } = pixels;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const bounds = dialog.getBoundingClientRect();
    width = canvas.width = Math.max(1, Math.round(bounds.width * ratio));
    height = canvas.height = Math.max(1, Math.round(bounds.height * ratio));
    const pitch = Math.max(2, Math.round(PITCH * ratio));
    const columns = Math.max(2, 2 * Math.ceil(width / (2 * pitch)));
    const rows = Math.max(2, 2 * Math.ceil(height / (2 * pitch)));
    field = new PixelField(columns, rows);
    const pitchX = width / columns;
    const pitchY = height / rows;
    const size = 0.97;
    cells = field.cells;
    for (const cell of cells) {
      cell.centerX = width / 2 + (cell.x / FIELD.pitch) * pitchX;
      cell.centerY = height / 2 + (cell.y / FIELD.pitch) * pitchY;
      cell.width = pitchX * size;
      cell.height = pitchY * size;
    }
    fill();
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    if (!field) return;
    if (field.state === "hover") {
      // Fully open: one seamless surface, no lattice.
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      return;
    }
    context.fillStyle = "#fff";
    for (const cell of cells) {
      if (cell.growth <= 0.002) continue;
      const w = cell.width * cell.growth;
      const h = cell.height * cell.growth;
      context.fillRect(cell.centerX - w / 2, cell.centerY - h / 2, w, h);
    }
    context.globalCompositeOperation = "source-in";
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";
  }

  function tick(time) {
    frame = 0;
    accumulator += Math.max(0, Math.min((time - previous) / 1000, 0.05));
    previous = time;
    while (accumulator >= FIXED_STEP && field.needsFrame) {
      field.step();
      accumulator -= FIXED_STEP;
    }
    if (open && field.front >= TEXT_AT) dialog.classList.add("has-text");
    draw();
    if (field.needsFrame) frame = requestAnimationFrame(tick);
    else if (!open) finishClose();
  }

  function run() {
    if (frame) return;
    previous = performance.now();
    accumulator = 0;
    frame = requestAnimationFrame(tick);
  }

  function render(entry) {
    const [problem, why, steps, now] = projectContext[entry.dataset.slug];
    const href = entry.querySelector(".project-card").href;
    const parts = [
      `<h3 id="case-modal-title">${entry.dataset.title}</h3>`,
      `<h4>Problem</h4>`, `<p>${problem}</p>`,
      `<h4>Why I built it</h4>`, `<p>${why}</p>`,
      `<h4>How it works</h4>`, ...steps.map(step => `<p class="case-step">${step}</p>`),
      `<h4>Now</h4>`, `<p>${now}</p>`,
      `<a class="case-link" href="${href}" target="_blank" rel="noopener">Open ${entry.dataset.title} →</a>`,
    ];
    content.innerHTML = parts.join("");
    [...content.children].forEach((child, index) => child.style.setProperty("--i", index));
    content.scrollTop = 0;
  }

  function show(entry, button) {
    cancelAnimationFrame(frame);
    frame = 0;
    trigger = button;
    render(entry);
    modal.hidden = false;
    dialog.classList.remove("has-text");
    page.inert = true;
    root.classList.add("case-open");
    void modal.offsetWidth;
    modal.classList.add("is-open");
    open = true;
    closeButton.focus({ preventScroll: true });
    dialog.classList.toggle("static-panel", !pixels || !context || motion.matches);
    if (dialog.classList.contains("static-panel")) {
      dialog.classList.add("has-text");
      return;
    }
    layout();
    field.setActive(true);
    run();
  }

  function finishClose() {
    modal.hidden = true;
    page.inert = false;
    trigger?.focus({ preventScroll: true });
    root.classList.remove("case-open");
    content.innerHTML = "";
    field = null;
    cells = [];
  }

  function hide() {
    if (!open) return;
    open = false;
    dialog.classList.remove("has-text");
    modal.classList.remove("is-open");
    if (motion.matches || !field) {
      finishClose();
      return;
    }
    field.setActive(false);
    run();
  }

  modal.addEventListener("click", event => {
    if (event.target.closest("[data-close]")) hide();
  });
  document.addEventListener("keydown", event => {
    if (!open) return;
    if (event.key === "Escape") hide();
    if (event.key === "Tab") {
      const focusable = [...dialog.querySelectorAll("button, a[href]")];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { last.focus(); event.preventDefault(); }
      else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
    }
  });
  new MutationObserver(() => { if (field) { fill(); draw(); } })
    .observe(root, { attributeFilter: ["data-theme"] });
  motion.addEventListener("change", () => {
    if (!motion.matches) {
      loadPixels().then(module => { pixels = module; });
    } else if (field) {
      cancelAnimationFrame(frame);
      frame = 0;
      field = null;
      if (open) dialog.classList.add("static-panel", "has-text");
      else finishClose();
    }
  });
  window.addEventListener("resize", () => {
    if (!open || !field) return;
    const wasOpen = field.state === "hover";
    layout();
    field.setActive(true, wasOpen || motion.matches);
    if (wasOpen) draw();
    else run();
  });

  const arrow = `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M18 8l4 4-4 4M2 12h20"/></svg>`;
  for (const entry of grid.children) {
    const slot = entry.querySelector(".case-study-slot");
    if (!slot) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Case study: " + entry.dataset.title);
    button.setAttribute("aria-haspopup", "dialog");
    button.className = "see-all-button case-study-button";
    button.innerHTML = `Case study${arrow}`;
    button.addEventListener("click", () => show(entry, button));
    slot.append(button);
  }
}
