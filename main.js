import {toggleTheme} from '/studio/ink.js?v=388';
// The portfolio must still initialize if the drawing module is unavailable.
if(document.getElementById('guestbook'))import('/studio/guestbook.js?v=395').catch(()=>{});
import { buildDesignTile, featuredDesigns, extraDesigns, projects, icon } from "/work.js?v=375";
import {motionRows} from "/studio/motion.js?v=385";
import {projectCard} from "/studio/projects.js?v=383";
import { addLiveDesigns, liveDesigns } from "/interactive/catalog.js?v=387";
import { attachPrompt } from "/interactive/prompts.js?v=386";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const shortcut = document.querySelector(".search-trigger kbd");
if (shortcut && !/Mac|iPhone|iPad/.test(navigator.platform)) shortcut.textContent = "Ctrl K";
const profileAge = document.querySelector(".profile-age");
if (profileAge) {
  const ageValue = profileAge.querySelector("span");
  const birthTime = new Date(2006, 8, 17).getTime();
  const millisecondsPerYear = 365.2425 * 24 * 60 * 60 * 1000;
  let ageTimer;

  function updateAge() {
    ageValue.textContent = ((Date.now() - birthTime) / millisecondsPerYear).toFixed(9);
  }

  let ageVisible = false;
  function startAgeTimer() {
    clearInterval(ageTimer);
    if (!ageVisible || document.hidden || pageCovered()) return;
    updateAge();
    ageTimer = setInterval(updateAge, reducedMotion.matches ? 1000 : 50);
  }

  updateAge();
  new IntersectionObserver(([entry]) => {
    ageVisible = entry.isIntersecting;
    startAgeTimer();
  }).observe(profileAge);
  document.addEventListener("visibilitychange", startAgeTimer);
  document.addEventListener("overlaychange", startAgeTimer);
  const { fontSize, fontFamily } = getComputedStyle(ageValue);
  function showAge() {
    profileAge.removeAttribute("data-pending");
  }
  document.fonts.load(`${fontSize} ${fontFamily}`).then(showAge, showAge);
  reducedMotion.addEventListener("change", startAgeTimer);
}

function pageCovered() {
  return document.documentElement.classList.contains("switching-theme") || document.querySelector(".page-frame[inert], dialog[open]") !== null;
}

const singleColumn = matchMedia("(max-width: 639px)");
const root = document.documentElement;
const nav = document.querySelector(".nav");
const cover = document.querySelector(".cover");
const collection = document.body.dataset.collection;
// Preserve bookmarks to UI demos from the previously combined gallery.
if (collection === "designs") {
  const demo = liveDesigns.find(([, slug]) => location.hash === "#design-" + slug);
  if (demo) location.replace("/fold/#designs/" + demo[1]);
}
const connectGrid = document.querySelector(".connect-grid");
// Keep observer offsets aligned with the fixed height of the sticky nav in styles.css.
const navHeight = nav.offsetHeight;

const contacts = [
  ["Mail", "mail", "mailto:hello@example.com"],
];
for (const [label, symbol, href] of connectGrid ? contacts : []) {
  const link = document.createElement("a");
  link.href = href;
  if (href.startsWith("https:") || new URL(href, location.href).pathname.endsWith(".pdf")) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  const glyph = icon(symbol, ["x", "github", "linkedin", "instagram"].includes(symbol) ? " brand-icon" : "");
  link.className = "connect-link" + (label === "Resume" ? " resume-link" : " social-link");
  link.title = label;
  link.setAttribute("aria-label",label);
  link.innerHTML = '<span class="connect-icon">' + glyph + '</span>' +
    (label === "Resume" ? '<span class="connect-label">Resume</span>' : '');
  connectGrid.append(link);
}

const hire = document.getElementById("hire-me");
if (hire) {
  const trigger = document.querySelector(".hire-button");
  const email = hire.querySelector(".hire-email a");
  const feedback = hire.querySelector('[role="status"]');
  let reset;
  function place() {
    if (!hire.matches(":popover-open")) return;
    const rect = trigger.getBoundingClientRect();
    if (rect.bottom < navHeight || rect.top > innerHeight) {
      hire.hidePopover();
      return;
    }
    const top = rect.top - 10 - hire.offsetHeight;
    const above = top >= navHeight + 8;
    hire.style.left = Math.max(12, Math.min(rect.left, innerWidth - 12 - hire.offsetWidth)) + "px";
    hire.style.top = Math.max(8, Math.min(above ? top : rect.bottom + 10, innerHeight - hire.offsetHeight - 8)) + "px";
    hire.style.transformOrigin = above ? "bottom left" : "top left";
  }
  hire.addEventListener("toggle", () => {
    const open = hire.matches(":popover-open");
    trigger.setAttribute("aria-expanded", open);
    if (open) {
      place();
      window.addEventListener("scroll", place, {passive:true});
      window.addEventListener("resize", place);
    } else {
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      clearTimeout(reset);
      feedback.textContent = "";
    }
  });
  hire.querySelector(".hire-email button").onclick = async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(email.textContent);
      feedback.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      feedback.textContent = "Selected";
    }
    reset = setTimeout(() => feedback.textContent = "", 1800);
  };
}

const phoneLayout = matchMedia("(width < 768px)");
// Only run previews in the visible area below the sticky bar.
const previewBounds = {
  rootMargin: `-${navHeight}px 0px 0px 0px`,
  threshold: [0, 0.00001],
};
// Every visible gallery tile plays independently. A small buffer gives incoming
// clips time to decode without running the entire collection off screen.
function watchGallery(grid) {
  const videos = [...grid.querySelectorAll("video")];
  if (!videos.length) return;
  const nearby = new Set();
  const loading = new WeakSet();
  // Let mobile media engines stream visible clips instead of retaining every
  // preview as a full in-memory blob after the visitor scrolls past.
  let directPlayback = phoneLayout.matches || matchMedia('(pointer: coarse)').matches;
  const progress = new WeakMap();
  let timer;

  function allowed() {
    return !document.hidden && !reducedMotion.matches && !pageCovered();
  }

  // Each preview is small enough to buffer once. Loop from memory so that
  // an HTTP range request cannot interrupt playback halfway through a clip.
  async function prepare(video) {
    loading.add(video);
    try {
      if (directPlayback) {
        video.src = video.dataset.src;
        return;
      }
      const response = await fetch(video.dataset.src);
      if (!response.ok) throw new Error("Preview unavailable");
      const url = URL.createObjectURL(await response.blob());
      // Some WebKit builds require a direct media URL for byte-range playback.
      function fallback() {
        if (video.src !== url) return;
        directPlayback = true;
        video.src = video.dataset.src;
        URL.revokeObjectURL(url);
        sync();
      }
      video.addEventListener("error", fallback, { once: true });
      video.src = url;
      setTimeout(() => {
        if (!video.readyState && nearby.has(video)) fallback();
      }, 1500);
    } catch {
      video.src = video.dataset.src;
    } finally {
      loading.delete(video);
      sync();
    }
  }

  function sync() {
    const play = allowed();
    clearInterval(timer);
    for (const video of nearby) {
      if (!play) {
        video.pause();
        progress.delete(video);
        if (reducedMotion.matches) video.classList.remove("is-playing");
      } else if (!video.hasAttribute("src")) {
        if (!loading.has(video)) prepare(video);
      } else if (video.paused && !video.error) {
        video.play().catch(() => {}); // Retain poster if autoplay is blocked.
      }
    }
    if (play && nearby.size) timer = setInterval(checkProgress, 2000);
  }

  // Some decoders stop advancing without emitting a pause or ended event.
  function checkProgress() {
    if (!allowed()) return;
    for (const video of nearby) {
      if (video.error || video.seeking || video.readyState < 3 || !Number.isFinite(video.duration)) continue;
      const time = video.currentTime;
      if (!video.paused && progress.get(video) === time) {
        video.currentTime = (time + 1 / 30) % video.duration;
      }
      progress.set(video, time);
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target: video, intersectionRatio } of entries) {
      if (intersectionRatio > 0) nearby.add(video);
      else {
        nearby.delete(video);
        progress.delete(video);
        video.pause();
      }
    }
    sync();
  }, previewBounds);
  for (const video of videos) {
    video.loop = true;
    video.muted = true;
    video.addEventListener("pause", () => {
      if (nearby.has(video) && allowed() && !video.error) sync();
    });
    video.addEventListener("playing", () => video.classList.add("is-playing"));
    video.addEventListener("error", () => video.classList.remove("is-playing"));
    observer.observe(video);
  }
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("overlaychange", sync);
  window.addEventListener("pageshow", sync);
  reducedMotion.addEventListener("change", sync);
}

// Keep preview decoders and the live clock idle underneath overlays.
let covered = pageCovered();
const overlayObserver = new MutationObserver(() => {
  const next = pageCovered();
  if (covered === next) return;
  covered = next;
  document.dispatchEvent(new Event("overlaychange"));
});
overlayObserver.observe(document.documentElement, { attributeFilter: ["class"] });
overlayObserver.observe(document.querySelector(".page-frame"), { attributeFilter: ["inert"] });
for (const dialog of document.querySelectorAll("dialog")) overlayObserver.observe(dialog, { attributeFilter: ["open"] });

const uiGrid = document.querySelector("#featured-ui");
if (uiGrid) {
  addLiveDesigns(uiGrid);
  for (const tile of uiGrid.children) attachPrompt(tile, tile.id.slice("design-".length));
}
const designGrid = document.querySelector("#design .design-grid, [data-collection='designs'] .design-grid");
if (designGrid) {
  const archive = collection === "designs";
  const designs = [...featuredDesigns, ...extraDesigns.slice(0, archive ? extraDesigns.length : 6)];
  for (const design of designs) designGrid.append(buildDesignTile(design));
  if (!archive) motionRows(designGrid, reducedMotion, pageCovered);
  watchGallery(designGrid);
}

const storyHost = document.querySelector("[data-story]");
if (storyHost) {
  const {story} = await import("/studio/stories.js?v=383");
  story(storyHost,storyHost.dataset.story);
  watchGallery(storyHost);
}
const projectGrid = document.querySelector(".project-grid");
if (projectGrid) {
  const displayedProjects = collection === "projects" ? projects : projects.slice(0, 4);
  projectGrid.append(...displayedProjects.map(projectCard));
  watchGallery(projectGrid);
}


const themeToggle = document.querySelector(".theme-toggle");
function setTheme(dark) {
  root.dataset.theme = dark ? "dark" : "light";
  root.classList.toggle("dark", dark);
  themeToggle.setAttribute("aria-pressed", dark);
  themeToggle.setAttribute("aria-label", dark ? "Light theme" : "Dark theme");
  themeToggle.querySelector("use").setAttribute("href", dark ? "#sun-icon" : "#moon-icon");
}
setTheme(root.dataset.theme === "dark");
window.addEventListener("storage", event => {
  if (event.key === "portfolio-theme" || event.key === null) {
    setTheme(event.newValue === "dark");
  }
});
themeToggle.addEventListener("click", () => toggleTheme(themeToggle, setTheme));

const searchDialog = document.querySelector(".search-dialog");
const searchInput = searchDialog.querySelector("input");
const searchResults = searchDialog.querySelector(".search-results");
const menuLayout = phoneLayout;
const menuToggle = nav.querySelector(".menu-toggle");
const navBrand = nav.querySelector(".brand");
const navLinks = nav.querySelector("#nav-links");
const menuControls = [menuToggle, ...navLinks.querySelectorAll("a")];

function setMenu(open) {
  const wasOpen = root.classList.contains("menu-open");
  root.classList.toggle("menu-open", open);
  menuToggle.setAttribute("aria-expanded", open);
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  navLinks.inert = menuLayout.matches && !open;
  if (open) {
    navLinks.scrollTop = 0;
    menuControls[1].focus({ preventScroll: true });
  } else if (wasOpen) {
    (menuLayout.matches ? menuToggle : navBrand).focus({ preventScroll: true });
  }
}

setMenu(false);
menuLayout.addEventListener("change", () => setMenu(false));
menuToggle.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
navLinks.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!root.classList.contains("menu-open") || !link) return;
  setMenu(false);
  if (link.getAttribute("href").startsWith("#")) {
    // Native fragment navigation resets focus after the click handler runs.
    requestAnimationFrame(() => {
      if (!root.classList.contains("menu-open")) menuToggle.focus({ preventScroll: true });
    });
  }
});
document.addEventListener("click", event => {
  if (!root.classList.contains("menu-open") || navLinks.contains(event.target) || menuToggle.contains(event.target)) return;
  setMenu(false);
  if (nav.contains(event.target)) return;
  event.preventDefault();
  event.stopPropagation();
}, true);
document.addEventListener("focusin", event => {
  if (root.classList.contains("menu-open") && !menuControls.includes(event.target)) {
    menuToggle.focus({ preventScroll: true });
  }
});

const sectionEntries = collection
  ? [["About", "/#about"], ["Contact", "/#contact"], ["Projects", "/#projects"], ["Design", "/#design"], ["UI", "/#ui"], ["Experience", "/#experience"], ["Education", "/#education"]]
  : [...document.querySelectorAll("main section[id]")].map(section => [section.querySelector("h2").textContent, "#" + section.id]);
const searchEntries = [
  ...sectionEntries,
  ["Guestbook", "#guestbook"],
  ...projects.map(([title, slug]) => [title + " · Case study", "/projects/" + slug + "/"]),
  ["Fold · UI components", "/fold/#designs"],
  ...liveDesigns.map(([title, slug]) => [title, document.getElementById("design-" + slug) ? "#design-" + slug : "/fold/#designs/" + slug]),
  ...featuredDesigns.map(([title, file]) => [title, (collection && collection !== "designs" ? "/designs/" : "") + "#design-" + file]),
  ...extraDesigns.map(([title, file]) => [title, (collection === "designs" ? "" : "/designs") + "#design-" + file]),
];
function updateSearch() {
  const query = searchInput.value.trim().toLowerCase();
  searchResults.replaceChildren();
  searchResults.scrollTop = 0;
  for (const [label, href] of searchEntries) {
    if (!label.toLowerCase().includes(query)) continue;
    const link = document.createElement("a");
    link.textContent = label;
    link.href = href;
    link.addEventListener("click", event => {
      searchDialog.close();
      if (!href.startsWith("#design-") || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const tile = document.getElementById(href.slice(1));
      showNow(href);
      tile?.scrollIntoView({ block: "start" });
      tile?.focus({ preventScroll: true });
      if (location.hash !== href) history.pushState(null, "", href);
    });
    searchResults.append(link);
  }
  if (!searchResults.children.length) searchResults.textContent = "No results";
}
function openSearch() {
  if (pageCovered()) return;
  if (root.classList.contains("menu-open")) setMenu(false);
  searchInput.value = "";
  updateSearch();
  searchDialog.showModal();
  searchDialog.scrollTop = 0;
  searchInput.focus();
}
searchInput.addEventListener("input", updateSearch);
searchInput.addEventListener("keydown", event => {
  if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
  const first = searchResults.querySelector("a");
  if (!first) return;
  if (event.key === "Enter") {
    event.preventDefault();
    first.click();
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    first.focus();
  }
});
searchResults.addEventListener("keydown", event => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  if (event.key === "ArrowDown") event.target.nextElementSibling?.focus();
  else (event.target.previousElementSibling || searchInput).focus();
});
document.querySelector(".search-trigger").addEventListener("click", openSearch);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && searchDialog.open) {
    event.preventDefault();
    searchDialog.close();
    return;
  }
  if (root.classList.contains("menu-open")) {
    if (event.key === "Escape") {
      event.preventDefault();
      setMenu(false);
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const index = menuControls.indexOf(document.activeElement);
      const next = index + (event.shiftKey ? -1 : 1);
      menuControls[(next + menuControls.length) % menuControls.length].focus();
      return;
    }
  }
  if (document.querySelector(".drawing[open]")) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openSearch();
  }
});

new IntersectionObserver(entries => {
  const entry = entries.at(-1);
  const pastHero = !entry.isIntersecting && entry.boundingClientRect.bottom <= entry.rootBounds.top;
  requestAnimationFrame(() => nav.classList.toggle("past-hero", pastHero));
}, { rootMargin: `-${navHeight}px 0px 0px 0px` }).observe(document.querySelector(".profile") || cover || storyHost);

function finishMedia(image) {
  image.classList.remove("media-pending", "media-fading");
  image.classList.add("media-ready");
}

for (const image of document.querySelectorAll("main img, .footer-art img")) {
  image.classList.add("media-pending");
  const decode = () => {
    image.decode().then(() => {
      if (reducedMotion.matches || image.closest("[data-reveal-instant]")) finishMedia(image);
      else image.classList.replace("media-pending", "media-fading");
    }, () => finishMedia(image));
  };
  if (image.complete) decode();
  else {
    image.addEventListener("load", decode, { once: true });
    image.addEventListener("error", () => finishMedia(image), { once: true });
  }
}

document.addEventListener("animationend", ({ animationName, target }) => {
  if (animationName === "section-in" || animationName === "fade-in") target.classList.remove("revealed");
  if (animationName === "media-in") finishMedia(target);
});

function stageReveal(element, delay = 0) {
  element.classList.add("awaiting");
  if (delay) element.style.setProperty("--stagger", `${delay}ms`);
}
function reveal(element) {
  element.classList.replace("awaiting", "revealed");
}
const revealObserver = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    revealObserver.unobserve(target);
    if (target.hasAttribute("data-grid")) Array.from(target.children).forEach(reveal);
    else reveal(target);
  }
}, { threshold: 0.05, rootMargin: "0px 0px 0px 0px" });

// Show the destination immediately, even when the anchor scroll itself is smooth.
function showNow(hash) {
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  target?.dispatchEvent(new Event("showtile", {bubbles:true}));
  const section = target?.closest("section") || target;
  if (!section) return;
  section.dataset.revealInstant = "";
  for (const image of section.querySelectorAll(".media-fading")) finishMedia(image);
  for (const element of [section, ...section.querySelectorAll(".awaiting, .revealed, [data-grid]")]) {
    element.classList.remove("awaiting", "revealed");
    revealObserver.unobserve(element);
  }
}
addEventListener("hashchange", () => showNow(location.hash));
document.addEventListener("click", event => {
  const link = event.target.closest('a[href*="#"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const url = new URL(link.href);
  if (url.origin === location.origin && url.pathname === location.pathname && url.hash) showNow(url.hash);
}, true);

reducedMotion.addEventListener("change", () => {
  if (!reducedMotion.matches) return;
  revealObserver.disconnect();
  document.querySelectorAll(".awaiting, .revealed").forEach(element => element.classList.remove("awaiting", "revealed"));
  document.querySelectorAll(".media-fading").forEach(finishMedia);
});
if (!reducedMotion.matches) {
  for (const element of document.querySelectorAll("[data-reveal], [data-grid]")) {
    if (!element.hasAttribute("data-grid")) {
      stageReveal(element, element.matches(".about-body") ? 55 : 0);
      revealObserver.observe(element);
    } else {
      const mediaGrid = element.matches(".design-grid, .project-grid");
      Array.from(element.children).forEach((child, index) => {
        const item = mediaGrid ? index % (singleColumn.matches ? 1 : 2) : index;
        stageReveal(child, mediaGrid ? 70 * item : 35 * item);
        if (mediaGrid) revealObserver.observe(child);
      });
      if (!mediaGrid) revealObserver.observe(element);
    }
  }
}
showNow(location.hash);
root.classList.add("motion-ready");
if (location.hash === "#guestbook" || /^#(design|work)-/.test(location.hash)) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
}
