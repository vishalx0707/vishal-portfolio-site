const directory = "/assets/print-resolve/";
const photoNames = ["soft-weather", "hold-the-light", "give-it-room", "run-toward-it"];
const groundNames = ["meadow-1", "meadow-2", "meadow-5"];
const clamp = (value, max = 1) => Math.min(max, Math.max(0, value));

async function decode(file) {
  const image = new Image();
  image.src = directory + file;
  await image.decode();
  return image;
}

function surface(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function ease(time) {
  // Solve x for cubic-bezier(.22, 1, .36, 1), then read its y coordinate.
  let low = 0;
  let high = 1;
  for (let i = 0; i < 14; i++) {
    const t = (low + high) / 2;
    const u = 1 - t;
    const x = 3 * u * u * t * .22 + 3 * u * t * t * .36 + t * t * t;
    if (x < time) low = t;
    else high = t;
  }
  return 1 - (1 - (low + high) / 2) ** 3;
}

// Refraction and bevels from the source clip's glassTiles and fluted passes.
function glassTexture(image, width, height, scale, kind) {
  const canvas = surface(width, height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const blur = (kind === "tiles" ? 16 : kind === "coarse" ? 6 : 1.6) * scale;
  ctx.filter = `blur(${blur}px)`;
  ctx.drawImage(image, -blur * 2, -blur * 2, width + blur * 4, height + blur * 4);
  const source = ctx.getImageData(0, 0, width, height).data;
  const result = ctx.createImageData(width, height);
  const pixels = result.data;
  const tau = Math.PI * 2;

  if (kind === "tiles") {
    const tile = 112 * scale;
    const intensity = .95;
    for (let y = 0; y < height; y++) {
      const row = y / tile + .37;
      const v = row % 1;
      const cy = y + (.5 - v) * tile;
      const sy = clamp(Math.floor(cy + (y - cy) * .8 + Math.sin(v * tau) * tile * .12 * intensity), height - 1);
      for (let x = 0; x < width; x++) {
        const u = (x / tile) % 1;
        const cx = x + (.5 - u) * tile;
        const sx = clamp(Math.floor(cx + (x - cx) * .8 + Math.sin(u * tau) * tile * .12 * intensity), width - 1);
        const light = Math.exp(-u * 16) + Math.exp(-v * 16);
        const dark = Math.exp((u - 1) * 22.4) + Math.exp((v - 1) * 22.4);
        const shade = 1 + intensity * (.09 * light - .06 * dark + .05 * (.5 - v));
        const dest = (y * width + x) * 4;
        const sample = (sy * width + sx) * 4;
        for (let k = 0; k < 3; k++) pixels[dest + k] = source[sample + k] * shade;
        pixels[dest + 3] = 255;
      }
    }
  } else {
    const coarse = kind === "coarse";
    const period = (coarse ? 44 : 15) * scale;
    const amplitude = (coarse ? 11 : 3.2) * scale;
    const highlight = coarse ? .10 : .05;
    for (let x = 0; x < width; x++) {
      const phase = x / period * tau;
      const wave = Math.sin(phase);
      const sx = clamp(Math.floor(x + wave * amplitude), width - 1);
      const shade = .94 + .06 * wave + highlight * Math.max(0, Math.cos(phase - .7)) ** 18;
      for (let y = 0; y < height; y++) {
        const dest = (y * width + x) * 4;
        const center = (y * width + sx) * 4;
        const above = y > 0 ? center - width * 4 : center;
        const below = y < height - 1 ? center + width * 4 : center;
        for (let k = 0; k < 3; k++) {
          pixels[dest + k] = (source[above + k] + source[center + k] + source[below + k]) * shade / 3;
        }
        pixels[dest + 3] = 255;
      }
    }
  }
  ctx.putImageData(result, 0, 0);
  return canvas;
}

function meadowSurface(image, width, height, ratio, pad) {
  const canvas = surface(width + 2 * pad, height + 2 * pad);
  const ctx = canvas.getContext("2d");
  const scale = Math.max(canvas.width / image.width, canvas.height / image.height) * 1.12;
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.imageSmoothingQuality = "high";
  ctx.filter = `blur(${7 * ratio}px)`;
  ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) * .55, w, h);
  ctx.filter = "none";
  const haze = ctx.createLinearGradient(0, pad, 0, pad + height);
  haze.addColorStop(0, "rgba(255,255,255,.10)");
  haze.addColorStop(.55, "rgba(255,255,255,.16)");
  haze.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function makeScene(canvas, photos, meadows, ratio) {
  const width = canvas.width;
  const height = canvas.height;
  const printHeight = Math.round(height * .62);
  const printWidth = Math.round(printHeight * photos[0].width / photos[0].height);
  const printX = Math.round((width - printWidth) / 2);
  const printY = Math.round((height - printHeight) / 2);
  const pad = Math.ceil(36 * ratio);
  const effectScale = height / 1080;
  const ground = meadows.map(photo => meadowSurface(photo, width, height, ratio, pad));
  const textures = photos.map(photo => ({ clear: photo }));
  const print = surface(printWidth, printHeight);
  const masked = surface(printWidth, printHeight);
  const ctx = canvas.getContext("2d", { alpha: false });
  const printCtx = print.getContext("2d");
  const maskCtx = masked.getContext("2d");
  ctx.imageSmoothingQuality = printCtx.imageSmoothingQuality = maskCtx.imageSmoothingQuality = "high";

  function texture(index, kind) {
    return textures[index][kind] ??= glassTexture(photos[index], printWidth, printHeight, effectScale, kind);
  }

  function drawMeadow(index, opacity, zoom, blur) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    if (blur > .1) ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(ground[index % ground.length], -width / 2 - pad, -height / 2 - pad);
    ctx.restore();
  }

  function drawPrint(from, to, phase, fade) {
    if (from === to || phase >= 1) {
      printCtx.drawImage(photos[to], 0, 0, printWidth, printHeight);
      return;
    }
    if (fade) {
      printCtx.drawImage(photos[from], 0, 0, printWidth, printHeight);
      printCtx.globalAlpha = phase;
      printCtx.drawImage(photos[to], 0, 0, printWidth, printHeight);
      printCtx.globalAlpha = 1;
      return;
    }

    const stages = [
      [from, "clear", from, "coarse", 0, .65],
      [from, "coarse", to, "tiles", .65, .92],
      [to, "tiles", to, "fine", .92, .988],
      [to, "fine", to, "clear", .988, 1],
    ];
    const [base, baseKind, next, nextKind, start, end] = stages.find(stage => phase < stage[5]);
    printCtx.drawImage(texture(base, baseKind), 0, 0, printWidth, printHeight);
    if (phase <= start) return;

    const feather = 150 * effectScale;
    const front = -feather / 2 + (phase - start) / (end - start) * (printHeight + feather);
    const gradient = maskCtx.createLinearGradient(0, front - feather / 2, 0, front + feather / 2);
    gradient.addColorStop(0, "#000");
    gradient.addColorStop(1, "transparent");
    maskCtx.globalCompositeOperation = "copy";
    maskCtx.drawImage(texture(next, nextKind), 0, 0, printWidth, printHeight);
    maskCtx.globalCompositeOperation = "destination-in";
    maskCtx.fillStyle = gradient;
    maskCtx.fillRect(0, 0, printWidth, printHeight);
    printCtx.drawImage(masked, 0, 0);
  }

  return (from, to, phase, fade, time) => {
    const zoom = fade ? 1 : 1.01 - .01 * Math.cos(time / 8000 * 2 * Math.PI);
    const blur = fade ? 0 : 12 * ratio * Math.sin(Math.PI * phase);
    drawMeadow(from, 1, zoom, blur);
    if (from !== to) drawMeadow(to, phase, zoom, blur);
    drawPrint(from, to, phase, fade);
    ctx.save();
    ctx.shadowColor = "rgba(34,48,52,.22)";
    ctx.shadowOffsetY = 12 * ratio;
    ctx.shadowBlur = 30 * ratio;
    ctx.drawImage(print, printX, printY);
    ctx.restore();
  };
}

export function mountPrintResolve(tile, reducedMotion, mobileLayout) {
  const canvas = tile.querySelector(".print-resolve");
  let assets;
  let loading;
  let visible = false;
  let frame = 0;
  let lastDraw = -Infinity;
  let target;
  let current;
  let transition;
  let draw;
  let dirty = true;
  let sizeDirty = true;
  let tileTop = 0;
  let tileHeight = 0;
  let canvasWidth = 0;
  let canvasHeight = 0;

  function schedule() {
    if (visible && !document.hidden && assets && !frame) frame = requestAnimationFrame(render);
  }

  function cacheTile({ top, height }) {
    tileTop = top + scrollY;
    tileHeight = height;
  }

  function render(time) {
    frame = 0;
    if (!visible || document.hidden) return;
    const fade = reducedMotion.matches;
    const progress = clamp((innerHeight + scrollY - tileTop) / (innerHeight + tileHeight));
    target = Math.min(photoNames.length - 1, Math.floor(progress * photoNames.length));
    if (sizeDirty) {
      sizeDirty = false;
      const ratio = mobileLayout.matches ? 1 : Math.min(devicePixelRatio, 2);
      const width = Math.round(canvasWidth * ratio);
      const height = Math.round(canvasHeight * ratio);
      if (!width || !height) return;
      if (!draw || width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
        draw = makeScene(canvas, ...assets, ratio);
        dirty = true;
      }
    }

    current ??= target;
    if (transition && time - transition.start >= transition.duration) {
      current = transition.to;
      transition = undefined;
      dirty = true;
    }
    // Sample continuously into target. Only start the latest selection once the current pass ends.
    if (!transition && target !== current) {
      if (fade) {
        current = target;
        dirty = true;
      } else {
        transition = { to: target, start: time, duration: 900 };
      }
    }

    if (transition && (!mobileLayout.matches || time - lastDraw >= 31)) {
      const elapsed = clamp((time - transition.start) / transition.duration);
      draw(current, transition.to, ease(elapsed), fade, time);
      lastDraw = time;
    } else if (!transition && (dirty || (!fade && time - lastDraw >= 30))) {
      draw(current, current, 0, fade, time);
      lastDraw = time;
      dirty = false;
    }

    if (transition || !fade) schedule();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    tileTop = entry.boundingClientRect.top + scrollY;
    if (!visible) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!assets && !loading) {
      loading = Promise.all([
        Promise.all(photoNames.map(name => decode(name + ".webp"))),
        Promise.all(groundNames.map(name => decode(name + ".png"))),
      ]).then(images => {
        assets = images;
        schedule();
      }).catch(() => {
        loading = undefined;
      });
    }
    schedule();
  }).observe(canvas);
  const resize = () => {
    sizeDirty = true;
    schedule();
  };
  new ResizeObserver(([{ contentRect }]) => {
    canvasWidth = contentRect.width;
    canvasHeight = contentRect.height;
    cacheTile(tile.getBoundingClientRect());
    resize();
  }).observe(canvas);
  addEventListener("resize", resize, { passive: true });
  mobileLayout.addEventListener("change", resize);
  addEventListener("scroll", schedule, { passive: true });
  document.addEventListener("visibilitychange", schedule);
  reducedMotion.addEventListener("change", () => {
    transition = undefined;
    dirty = true;
    schedule();
  });
}
