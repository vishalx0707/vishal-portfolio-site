// Wrap cards only after they leave the viewport so each clip uses one decoder.
export function motionRows(grid, reduced, covered) {
  const tiles = [...grid.children];
  for (const direction of [-1, 1]) {
    const row = document.createElement("div");
    row.className = "motion-row";
    const cards = direction < 0
      ? tiles.slice(0, 2).concat(tiles.slice(4, 7))
      : tiles.slice(2, 4).concat(tiles.slice(7));
    row.append(...cards);
    grid.append(row);
    animate(row, cards, direction, reduced, covered);
  }
}

function animate(row, cards, direction, reduced, covered) {
  const compact = row.clientWidth < 650;
  let phase = compact ? (direction < 0 ? 0.05 : -0.015) : 0;
  const captions = cards.map(card => card.querySelector('.caption'));
  let step, width, viewport, titleWidths, frame, previous, pointer;
  let visible = false, hovered = false, focused = false, holdUntil = 0;
  function draw() {
    const length = cards.length;
    phase = (phase % length + length) % length;
    cards.forEach((card, index) => {
      const x = ((index + phase + 1) % length - 1) * step;
      card.style.transform = 'translate3d(' + x + 'px,0,0)';
      // Keep the outgoing title aligned with the visible edge of its clip.
      // Fade it before the remaining strip becomes narrower than the text.
      const visibleWidth = Math.min(viewport, x + width) - Math.max(0, x);
      const caption = captions[index];
      caption.style.transform = x < 0 ? 'translateX(' + -x + 'px)' : '';
      caption.style.opacity = Math.max(0, Math.min(1, (visibleWidth - titleWidths[index]) / 32));
    });
  }
  function tick(now) {
    if (previous && now > holdUntil) {
      phase += direction * Math.min(50, now - previous) / 15500;
      draw();
    }
    previous = now;
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (visible && !reduced.matches && !hovered && !focused && !pointer && !document.hidden && !covered()) {
      frame = requestAnimationFrame(tick);
    }
  }
  function measure() {
    viewport = row.clientWidth;
    width = cards[0].getBoundingClientRect().width;
    titleWidths = captions.map(caption => caption.offsetWidth);
    step = width + parseFloat(getComputedStyle(row).columnGap);
    if (!reduced.matches) {
      row.scrollLeft = 0;
      draw();
    } else {
      for (const caption of captions) {
        caption.style.removeProperty('transform');
        caption.style.removeProperty('opacity');
      }
    }
    sync();
  }
  function reveal(event) {
    const card = event.target.closest('.design-tile');
    if (!card || reduced.matches) return;
    const x = card.getBoundingClientRect().left - row.getBoundingClientRect().left;
    if (x < 0 || x + width > row.clientWidth) {
      phase = ((row.clientWidth - width) / 2) / step - cards.indexOf(card);
      draw();
    }
    holdUntil = performance.now() + 2400;
  }
  row.addEventListener("showtile", reveal);
  row.addEventListener("focusin", event => {
    focused = event.target.matches(":focus-visible");
    if (focused) reveal(event);
    sync();
  });
  row.addEventListener("focusout", () => { focused = false; sync(); });
  row.addEventListener("pointerenter", e => { hovered = e.pointerType === "mouse"; sync(); });
  row.addEventListener("pointerleave", () => { hovered = false; sync(); });
  row.addEventListener("pointerdown", e => {
    if (reduced.matches || !e.isPrimary || e.button) return;
    pointer = {id:e.pointerId, x:e.clientX, y:e.clientY, start:phase};
    row.setPointerCapture(e.pointerId);
    sync();
  });
  row.addEventListener("pointermove", e => {
    if (pointer?.id !== e.pointerId) return;
    const dx = e.clientX - pointer.x;
    if (!pointer.dragging && (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(e.clientY - pointer.y))) return;
    pointer.dragging = true;
    phase = pointer.start + dx / step;
    draw();
  });
  row.addEventListener("lostpointercapture", e => {
    if (pointer?.id !== e.pointerId) return;
    pointer = null;
    holdUntil = performance.now() + 1100;
    sync();
  });
  new ResizeObserver(measure).observe(row);
  document.fonts.ready.then(measure);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(row);
  reduced.addEventListener("change", measure);
  document.addEventListener("overlaychange", sync);
  document.addEventListener("visibilitychange", sync);
  measure();
}
