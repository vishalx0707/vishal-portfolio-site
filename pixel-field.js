// The original growth lattice remains the home of every cell. A separate,
// bounded spring field keeps the perimeter alive without moving the interior.
export const FIELD = Object.freeze({ pitch: 5, pixelSize: 4.95 });
const FIXED_STEP = 1 / 120;
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const smoothstep = (value) => value * value * (3 - 2 * value);

function hash(x, y, seed) {
  let value = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
  value = Math.imul(value ^ value >>> 13, 1274126177);
  return ((value ^ value >>> 16) >>> 0) / 4294967295;
}

function noise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

// Compute how growth travels through adjacent cells. Uneven local resistance
// creates connected lobes and delayed pockets instead of a geometric wipe.
function arrivalField(columns, rows) {
  const count = columns * rows;
  const arrivals = new Float64Array(count).fill(Infinity);
  const resistance = new Float64Array(count);
  const heap = [];
  const push = (index, time) => {
    const item = { index, time };
    let position = heap.length;
    heap.push(item);
    while (position > 0) {
      const parent = (position - 1) >> 1;
      if (heap[parent].time <= time) break;
      heap[position] = heap[parent];
      position = parent;
    }
    heap[position] = item;
  };
  const pop = () => {
    const first = heap[0];
    const last = heap.pop();
    if (heap.length) {
      let position = 0;
      while (position * 2 + 1 < heap.length) {
        let child = position * 2 + 1;
        if (child + 1 < heap.length && heap[child + 1].time < heap[child].time) child++;
        if (heap[child].time >= last.time) break;
        heap[position] = heap[child];
        position = child;
      }
      heap[position] = last;
    }
    return first;
  };

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const terrain = 0.65 * noise(col / 12, row / 12, 41)
        + 0.30 * noise(col / 4.5, row / 4.5, 173)
        + 0.05 * noise(col / 1.7, row / 1.7, 967);
      resistance[row * columns + col] = 0.28 + 2.8 * terrain * terrain;
    }
  }
  for (const row of [rows / 2 - 1, rows / 2]) {
    for (const col of [columns / 2 - 1, columns / 2]) {
      const index = row * columns + col;
      arrivals[index] = 0;
      push(index, 0);
    }
  }
  const neighbors = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx || dy) neighbors.push({ dx, dy, travel: Math.hypot(dx / columns, dy / rows) });
    }
  }
  while (heap.length) {
    const { index, time } = pop();
    if (time !== arrivals[index]) continue;
    const col = index % columns;
    const row = Math.floor(index / columns);
    for (const { dx, dy, travel } of neighbors) {
      const nextCol = col + dx;
      const nextRow = row + dy;
      if (nextCol < 0 || nextCol >= columns || nextRow < 0 || nextRow >= rows) continue;
      const next = nextRow * columns + nextCol;
      const nextTime = time + travel * (resistance[index] + resistance[next]) / 2;
      if (nextTime < arrivals[next]) {
        arrivals[next] = nextTime;
        push(next, nextTime);
      }
    }
  }
  // Preserve the irregular arrival order while distributing visible growth
  // across the full transition. Raw travel times otherwise fill most cells
  // early, leaving only a few slow corner cells for the end.
  const order = Array.from({ length: count }, (_, index) => index)
    .sort((a, b) => arrivals[a] - arrivals[b]);
  const percentiles = new Float64Array(count);
  for (let rank = 0; rank < count; rank++) {
    const index = order[rank];
    percentiles[index] = arrivals[index] === 0 ? 0 : rank / (count - 1);
  }
  return percentiles;
}

export class PixelField {
  constructor(columns, rows) {
    this.boundaryTime = 0;
    this.edgeActivity = 0;
    this.edgeActivityVelocity = 0;
    this.static = false;
    this.front = 0;
    this.frontVelocity = 0;
    this.requested = false;
    this.state = 'idle';
    this.liveCount = 0;
    this.cells = [];
    this.boundary = [];
    const { pitch } = FIELD;
    const halfWidth = (columns - 1) * pitch / 2;
    const halfHeight = (rows - 1) * pitch / 2;
    const arrivals = arrivalField(columns, rows);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const x = col * pitch - halfWidth;
        const y = row * pitch - halfHeight;
        const layer = Math.min(col, row, columns - 1 - col, rows - 1 - row);
        const normalX = Math.sign(x) * Math.max(0, 1 - (halfWidth - Math.abs(x)) / (pitch * 4));
        const normalY = Math.sign(y) * Math.max(0, 1 - (halfHeight - Math.abs(y)) / (pitch * 4));
        const normalLength = Math.hypot(normalX, normalY) || 1;
        const cell = {
          x, y,
          offsetX: 0, offsetY: 0,
          velocityX: 0, velocityY: 0,
          edgeWeight: [1, 0.55, 0.18][layer] || 0,
          normalX: normalX / normalLength,
          normalY: normalY / normalLength,
          edgeCoordinate: Math.atan2(y / halfHeight, x / halfWidth),
          edgeOmega: 7.5 + 2 * hash(col, row, 439),
          edgePhase: hash(col, row, 593) * Math.PI * 2,
          edgePhase2: hash(col, row, 827) * Math.PI * 2,
          edgeRate: 0.8 + 0.3 * hash(col, row, 997),
          threshold: 0.012 + arrivals[row * columns + col] * 0.83,
          growthWidth: 0.07 + 0.04 * noise(col / 3.3, row / 3.3, 113),
          omega: 1.2 * (14 + 4 * noise(col * 0.77, row * 0.77, 59)
            + 2 * noise(col / 5, row / 5, 73)),
          growth: 0,
          growthVelocity: 0,
        };
        this.cells.push(cell);
        if (cell.edgeWeight) this.boundary.push(cell);
      }
    }
  }

  get animating() {
    return this.state === 'entering' || this.state === 'exiting';
  }

  get needsFrame() {
    return this.animating;
  }

  setActive(active, instant) {
    if (instant) {
      this.static = true;
      this.requested = active;
      this.front = Number(active);
      this.frontVelocity = 0;
      this.state = active ? 'hover' : 'idle';
      this.liveCount = active ? this.cells.length : 0;
      for (const cell of this.cells) {
        cell.growth = this.front;
        cell.growthVelocity = 0;
      }
      this.resetBoundary();
      return;
    }
    this.static = false;
    if (active === this.requested) return;
    this.requested = active;
    this.state = active ? 'entering' : 'exiting';
    // No reset: front, cell sizes, and all velocities remain untouched.
  }

  step(dt = FIXED_STEP) {
    if (!this.needsFrame) return;
    this.stepGrowth(dt);
  }

  stepGrowth(dt) {
    const goal = this.requested ? 1 : 0;
    // The front runs on a faster clock than the cells so the center can
    // open early while the outer cells still ease into their final size.
    const omega = this.requested ? 20 : 34;

    // Exact critically damped integration gives smooth acceleration and braking.
    const offset = this.front - goal;
    const impulse = this.frontVelocity + omega * offset;
    const decay = Math.exp(-omega * dt);
    this.front = goal + (offset + impulse * dt) * decay;
    this.frontVelocity = (this.frontVelocity - omega * impulse * dt) * decay;

    let liveCount = 0;
    let settledCount = 0;
    for (const cell of this.cells) {
      const exposure = clamp01((this.front - cell.threshold) / cell.growthWidth);
      const target = smoothstep(exposure);
      const cellOmega = cell.omega * (this.requested ? 2.4 : 3);
      const cellOffset = cell.growth - target;
      const cellImpulse = cell.growthVelocity + cellOmega * cellOffset;
      const cellDecay = Math.exp(-cellOmega * dt);
      cell.growth = target + (cellOffset + cellImpulse * dt) * cellDecay;
      cell.growthVelocity = (cell.growthVelocity - cellOmega * cellImpulse * dt) * cellDecay;
      if (cell.growth > 0.001) liveCount++;
      if (Math.abs(cell.growth - goal) < 0.04) settledCount++;
    }
    this.liveCount = liveCount;

    if (settledCount === this.cells.length && Math.abs(this.front - goal) < 0.03) {
      // Finish only the size animation. The independent boundary field keeps
      // running throughout hover, while the interior remains anchored.
      for (const cell of this.cells) {
        cell.growth = goal;
        cell.growthVelocity = 0;
      }
      this.front = goal;
      this.frontVelocity = 0;
      this.liveCount = goal ? this.cells.length : 0;
      this.state = this.requested ? 'hover' : 'idle';
    }
  }

  stepBoundary(dt) {
    // Ease motion in as the existing surface finishes growing. On release,
    // drive the activity back to zero without resetting positions or momentum.
    const activityGoal = this.requested
      ? smoothstep(clamp01((this.front - 0.90) / 0.08))
      : 0;
    const activityOmega = 5.5;
    const activityOffset = this.edgeActivity - activityGoal;
    const activityImpulse = this.edgeActivityVelocity + activityOmega * activityOffset;
    const activityDecay = Math.exp(-activityOmega * dt);
    this.edgeActivity = activityGoal + (activityOffset + activityImpulse * dt) * activityDecay;
    this.edgeActivityVelocity = (this.edgeActivityVelocity - activityOmega * activityImpulse * dt) * activityDecay;

    const time = this.boundaryTime;
    for (const cell of this.boundary) {
      const s = cell.edgeCoordinate;
      // Neighboring cells share slow, continuous forces; tiny individual
      // components and different spring strengths keep them independent.
      const normal = 0.58 * Math.sin(s * 19 + time * 0.62)
        + 0.28 * Math.sin(s * 43 - time * 0.91 + 0.7)
        + 0.07 * Math.sin(cell.edgePhase + time * 0.87);
      const tangent = 0.45 * Math.sin(s * 13 - time * 0.54 + 1.2)
        + 0.21 * Math.sin(s * 31 + time * 0.79)
        + 0.06 * Math.sin(cell.edgePhase2 + time * cell.edgeRate);
      const weight = cell.edgeWeight * this.edgeActivity
        * smoothstep(clamp01((cell.growth - 0.95) / 0.05));
      const targetX = (cell.normalX * normal - cell.normalY * tangent) * weight;
      const targetY = (cell.normalY * normal + cell.normalX * tangent) * weight;
      const omega = cell.edgeOmega;
      const decay = Math.exp(-omega * dt);
      const offsetX = cell.offsetX - targetX;
      const offsetY = cell.offsetY - targetY;
      const impulseX = cell.velocityX + omega * offsetX;
      const impulseY = cell.velocityY + omega * offsetY;
      cell.offsetX = targetX + (offsetX + impulseX * dt) * decay;
      cell.offsetY = targetY + (offsetY + impulseY * dt) * decay;
      cell.velocityX = (cell.velocityX - omega * impulseX * dt) * decay;
      cell.velocityY = (cell.velocityY - omega * impulseY * dt) * decay;
    }
  }

  resetBoundary() {
    // Once invisible, residual offsets can be cleared without a visual snap.
    this.edgeActivity = this.edgeActivityVelocity = 0;
    for (const cell of this.boundary) {
      cell.offsetX = cell.offsetY = cell.velocityX = cell.velocityY = 0;
    }
  }
}

const palettes = {
  light: { stops: ["#04050c", "#03040a", "#000000"], text: "#ffffff" },
  dark: { stops: ["#ebecf1", "#ecedf1", "#f3f3f3"], text: "#000000" },
};

export function createProjectFields() {
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const shown = new Map();
  let frame = 0;
  let previousTime = 0;
  let accumulator = 0;

  function stop() {
    cancelAnimationFrame(frame);
    frame = previousTime = accumulator = 0;
  }

  function wake() {
    if (frame || document.hidden) return;
    for (const surface of shown.values()) {
      if (!surface.field.needsFrame) continue;
      if (!previousTime) previousTime = performance.now();
      frame = requestAnimationFrame(tick);
      return;
    }
  }

  function tick(timestamp) {
    frame = 0;
    accumulator += Math.max(0, Math.min((timestamp - previousTime) / 1000, 0.05));
    previousTime = timestamp;
    const steps = Math.floor(accumulator / FIXED_STEP);
    accumulator -= steps * FIXED_STEP;
    for (const surface of shown.values()) {
      const { panel, field } = surface;
      for (let step = 0; step < steps; step++) field.step();
      if (field.state === "idle") {
        surface.clear();
        continue;
      }
      surface.draw();
    }
    wake();
    if (!frame) stop();
  }

  const observer = new ResizeObserver(entries => {
    for (const { target } of entries) shown.get(target)?.resize();
  });
  new MutationObserver(() => {
    for (const surface of shown.values()) surface.updateTheme();
  }).observe(root, { attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else wake();
  });
  motion.addEventListener("change", () => {
    for (const surface of shown.values()) {
      if (surface.panel.classList.contains("is-open")) surface.open();
      else if (motion.matches) surface.clear();
    }
    wake();
  });

  return panel => {
    const canvas = panel.querySelector("canvas");
    const context = canvas.getContext("2d");

    let maskURL = "";
    let objectURL = "";
    let encoding = false;
    let pending = false;
    function setMask(value) {
      if (value === maskURL) return;
      maskURL = value;
      panel.style.setProperty("-webkit-mask-image", value);
      panel.style.setProperty("mask-image", value);
    }
    let gradient;
    let palette;
    let displayScale;
    let pixelSize;
    let interior;
    let width;
    let height;

    function cacheGradient() {
      gradient = context.createLinearGradient(0, 0, 0, height);
      palette.stops.forEach((color, index) => gradient.addColorStop(index / 2, color));
    }

    const surface = {
      panel,
      field: null,
      open() {
        const firstOpen = !shown.has(panel);
        panel.classList.add("has-field", "is-open");
        if (firstOpen) {
          shown.set(panel, surface);
          observer.observe(panel);
          palette = palettes[root.dataset.theme] || palettes.light;
          surface.resize();
        }
        surface.field.setActive(true, motion.matches);
        surface.draw();
        wake();
      },
      close() {
        panel.classList.remove("is-open");
        if (!surface.field) return;
        if (motion.matches) surface.clear();
        else surface.field.setActive(false);
        wake();
      },
      clear() {
        observer.unobserve(panel);
        shown.delete(panel);
        surface.field = null;
        maskURL = "";
        panel.style.removeProperty("-webkit-mask-image");
        panel.style.removeProperty("mask-image");
        panel.classList.remove("has-field", "is-open");
      },
      resize() {
        const ratio = 1; // the canvas is only a mask; 1x keeps per-frame encoding cheap
        const bounds = panel.getBoundingClientRect();
        const nextWidth = Math.max(1, Math.round(bounds.width * ratio));
        const nextHeight = Math.max(1, Math.round(bounds.height * ratio));
        const pitch = Math.round(FIELD.pitch * ratio);
        if (surface.field && width === nextWidth && height === nextHeight
          && displayScale === pitch / FIELD.pitch) return;
        width = canvas.width = nextWidth;
        height = canvas.height = nextHeight;
        // Align pitch and origin to device pixels. Fractional cell sizes
        // preserve the faint seams through growth and at rest.
        displayScale = pitch / FIELD.pitch;
        pixelSize = FIELD.pixelSize * displayScale;
        const columns = Math.max(2, 2 * Math.ceil(width / (2 * pitch)));
        const rows = Math.max(2, 2 * Math.ceil(height / (2 * pitch)));
        if (!surface.field) surface.field = new PixelField(columns, rows);
        const { cells } = surface.field;
        const last = cells[cells.length - 1];
        // Keep the existing spring state across resize. Refit its grid to
        // the new surface with a whole-device-pixel pitch on each axis.
        const countX = last.x * 2 / FIELD.pitch + 1;
        const countY = last.y * 2 / FIELD.pitch + 1;
        const pitchX = Math.ceil(width / countX);
        const pitchY = Math.ceil(height / countY);
        const centerX = Math.floor((width - pitchX * countX) / 2) + pitchX * countX / 2;
        const centerY = Math.floor((height - pitchY * countY) / 2) + pitchY * countY / 2;
        interior = new Path2D();
        for (const cell of cells) {
          cell.centerX = centerX + cell.x / FIELD.pitch * pitchX;
          cell.centerY = centerY + cell.y / FIELD.pitch * pitchY;
          cell.width = pitchX * pixelSize / pitch;
          cell.height = pitchY * pixelSize / pitch;
          if (!cell.edgeWeight) {
            interior.rect(cell.centerX - cell.width / 2, cell.centerY - cell.height / 2, cell.width, cell.height);
          }
        }
        cacheGradient();
        surface.draw();
      },
      updateTheme() {
        const nextPalette = palettes[root.dataset.theme] || palettes.light;
        if (palette === nextPalette) return;
        palette = nextPalette;
        cacheGradient();
        surface.draw();
      },
      draw() {
        const { field } = surface;
        if (field.state === "hover") {
          // Fully open: one seamless glass surface, no lattice, no mask.
          setMask("none");
          return;
        }
        context.clearRect(0, 0, width, height);
        context.fillStyle = "#fff";
        for (const cell of field.cells) {
          if (cell.growth <= 0.001) continue;
          const w = cell.width * cell.growth;
          const h = cell.height * cell.growth;
          context.fillRect(cell.centerX - w / 2, cell.centerY - h / 2, w, h);
        }
        // Encode off the main thread; drop frames while one encode is in flight.
        if (encoding) { pending = true; return; }
        encoding = true;
        canvas.toBlob(blob => {
          encoding = false;
          if (blob && surface.field && surface.field.state !== "hover" && surface.field.state !== "idle") {
            const url = URL.createObjectURL(blob);
            setMask(`url(${url})`);
            if (objectURL) URL.revokeObjectURL(objectURL);
            objectURL = url;
          }
          if (pending) { pending = false; if (surface.field && surface.field.animating) surface.draw(); }
        });
      },
    };
    return surface;
  };
}
