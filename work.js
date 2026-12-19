

export const featuredDesigns = [
  ["Design, build, ship · scroll site", "site-4000-scroll-desktop", "motion01-still.png", "?v=322"],
  ["Welcome to my world · intro", "welcome-loop", "welcome-7000.png"],
  ["Orbit · brand chain", "09-orbit-chain"],
  ["Signal · type to bars", "21-type-to-bars"],
];
export const extraDesigns = [
  ["Stack wave", "19-stack-wave", "clip-19-stack-wave.jpg"],
  ["Halden · saltire", "01-halden-saltire"],
  ["Ostra · lens", "02-ostra-lens"],
  ["Meridian · plus", "03-meridian-plus"],
  ["Lowtide · tickets", "05-lowtide-tickets"],
  ["Kerf · square", "11-kerf-square"],
  ["Hush · app", "13-hush-app"],
  ["Ribbed light", "15-ribbed-light"],
  ["Glass card", "16-glass-card"],
  ["Focus stack", "17-focus-stack"],
  ["Wall collapse", "18-wall-collapse"],
  ["Letters to steps", "20-letters-steps"],
  ["Nerve · montage", "22-nerve-montage"],
];

export const projects = [
  ["grit", "grit", "https://grit.blue", "A browser studio for dither, type and glass effects."],
  ["Helm", "helm", "https://helm-gamma-nine.vercel.app", "Steer laptop AI agents from your phone."],
  ["TermCute", "termcute", "https://termcute.vercel.app/", "An animated CLI that themes Windows Terminal."],
  ["TasteCode", "tastecode", "https://tastecode-green.vercel.app", "Carry your coding taste into any AI agent."],
  ["Brutal Awake", "brutal-awake", "https://github.com/vishalx0707/brutal-awake", "One Windows toggle that keeps your PC awake."],
];

const posterSizes = "(max-width: 639px) 100vw, (max-width: 899px) 50vw, 500px";
const clipVersion = "?v=343";

export const projectContext = {
  "grit": [
    "I wanted to make textures and glass effects for my designs, but I didn’t know Photoshop well enough to get the results I had in mind.",
    "I built grit so I could experiment with those effects directly in my browser.",
    [
      "Start with an image and choose from 319 styles, including dither, ASCII, glass and Thermal Vision.",
      "Stack effects, add text and mask a subject so type can sit behind it.",
      "Open the studio and start working without an account.",
    ],
    "I still use it in my design work, including grit’s own landing page.",
  ],
  "helm": [
    "With classes six days a week, I had only a few hours at my laptop to work with Claude Code.",
    "I built Helm so I could keep working with the agents on my laptop from my phone at college.",
    [
      "Pair the phone with the desktop app to send prompts and see responses through a relay.",
      "A built-in keep-awake switch brings the idea behind Brutal Awake into Helm so my laptop can keep running.",
    ],
    "Helm still works. I moved to T3 Code because the connection was more reliable for me.",
  ],
  "termcute": [
    "I spent hours using Claude Code in Windows Terminal and got tired of looking at the same black-and-white screen.",
    "I built TermCute so I could change how my terminal looked from the command line.",
    [
      "Preview and apply acrylic glass, Retro CRT, Retro Amber, Retro Commodore, Retro Cyberpunk or AMOLED.",
      "Set a custom background image from a local file or the clipboard.",
      "Restore my original Windows Terminal settings from a backup.",
    ],
    "I still use acrylic glass with a custom background and switch themes when I feel like it.",
  ],
  "tastecode": [
    "When I used coding agents, I kept asking them to simplify code that had grown more complicated than the task called for.",
    "I built TasteCode to give my agents a written set of preferences they could use on each task.",
    [
      "Keep my preferences in a Markdown file and pass them to Claude Code with a CLI plugin.",
      "Record why I accepted or rejected a change and turn recurring feedback into rules.",
    ],
    "I used it a few times. It was an experiment in carrying my coding taste across projects.",
  ],
  "brutal-awake": [
    "When I left my laptop running, Windows could put it to sleep in the middle of an agent run. Changing my power settings every time took too many steps.",
    "I built a small Rust app to keep my Windows laptop awake with one switch.",
    [
      "Turn the switch on to prevent idle sleep and display timeout, even when the app is minimized.",
      "Turn it off or close the app to return to normal Windows behavior.",
    ],
    "I still use it day to day when I leave agents running.",
  ],
};

export function icon(name, extraClass = "") {
  return '<svg class="icon' + extraClass + '" aria-hidden="true"><use href="#' + name + '-icon"/></svg>';
}

function loopPreview(file, folder = "/assets/previews/") {
  return `<video class="loop" data-src="${folder}${file}.mp4${clipVersion}" preload="none" muted playsinline
    disablepictureinpicture disableremoteplayback aria-hidden="true"></video>`;
}

export function buildDesignTile([title, file, still = file + ".jpg", version = ""]) {
  const poster = "/assets/posters/" + still.replace(/\.[^.]+$/, "");
  const tile = document.createElement("article");
  tile.className = "design-tile";
  tile.id = "design-" + file;
  tile.tabIndex = -1;
  const media = `<img class="design-poster" src="${poster}-720.webp${version}" srcset="${poster}-360.webp${version} 360w, ${poster}-720.webp${version} 720w" sizes="${posterSizes}" alt="" loading="${file === "welcome-loop" ? "eager" : "lazy"}" decoding="async">
        ${loopPreview(file, "/assets/gallery-v1/")}`;
  tile.innerHTML = `
    <div class="design-image">
      <div class="media-zoom">${media}</div>
    </div>
    <div class="caption">${title}</div>`;
  return tile;
}


export function buildProjectCard([title, slug, href, description]) {
  const hasClip = slug === "helm" || slug === "grit";
  const file = slug + (hasClip ? "-showcase-v1" : "-cover");
  const poster = "/assets/posters/" + file;
  const image = `<img${hasClip ? "" : ' class="media-zoom"'} src="${poster}-720.webp" srcset="${poster}-360.webp 360w, ${poster}-720.webp 720w" sizes="${posterSizes}" loading="lazy" decoding="async" alt="" width="1440" height="${hasClip ? 810 : 900}">`;
  const media = hasClip ? `<div class="media-zoom">${image}${loopPreview(file)}</div>` : image;
  const card = document.createElement("a");
  card.className = hasClip ? `project-card project-card--${slug}` : "project-card";
  card.href = href;
  card.target = "_blank";
  card.rel = "noopener";
  card.innerHTML = `
    <div class="project-image">${media}</div>
    <div class="project-body"><h3>${title}</h3>${icon("arrow-up-right", " project-arrow")}<p>${description}</p></div>`;

  const entry = document.createElement("article");
  entry.className = "project-entry";
  entry.dataset.slug = slug;
  entry.dataset.title = title;
  entry.innerHTML = `<div class="case-study-row"><span class="case-study-slot"></span></div>`;
  entry.prepend(card);
  return entry;
}

export async function setupProjectContext(grid) {
  let module;
  try {
    module = await import("/case-study.js?v=366");
  } catch {
    // A navigation can interrupt the import. Retry on return or reconnect.
    if (document.hidden) await new Promise(resolve => window.addEventListener("pageshow", resolve, { once: true }));
    if (!navigator.onLine) await new Promise(resolve => window.addEventListener("online", resolve, { once: true }));
    module = await import("/case-study.js?v=366&retry=1").catch(() => null);
  }
  module?.setupCaseStudies(grid, projectContext);
}
