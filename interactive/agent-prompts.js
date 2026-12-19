const shapes = {
  'Tidal Loop': 'Follow a closed ring of radius 1.12 + 0.08 cos(3t), height 0.35 sin(2t). Twist a 0.73 by 0.34 elliptical section through 1.5 turns, with 156 fine ribs.',
  'Solar Bloom': 'Use a six-lobed ring with radius 1.18 + 0.16 cos(6t), height 0.18 sin(6t), a 0.33 by 0.22 section, three twists and 174 ribs.',
  Trefoil: 'Follow a trefoil knot, winding twice around with radius 1 + 0.43 cos(3t) and height 0.54 sin(3t). Give its circular tube radius 0.37 and 240 ribs.',
  Pinwheel: 'Use a ring of radius 1.05 with height 0.12 sin(3t). Twist a flat 0.86 by 0.18 section twice and add 64 broad ribs.',
  Slipstream: 'Sweep a 0.43 by 0.39 ellipse along (1.25 cos(t), 0.64 sin(2t), 0.49 sin(t)). Twist once and add 138 ribs.',
  'Night Orchid': 'Sweep a 0.54 by 0.15 ellipse along a five-lobed ring of radius 1.13 + 0.075 sin(5t) with height 0.22 cos(5t). Use 2.5 twists and 160 ribs.'
}
const studies = {
  collection: 'Center a cobalt blue glass pill and a matching circular bookmark button in a neutral grid room. Both activate the same action. Start at “Add to collection”. Toggle the saved flag locally, show “Updating” for 850 ms, then “Collected” or “Removed” for 1450 ms. Settle on the opposite action and update the bookmark icon. Prevent repeat clicks while pending. Restore the flag after reload and show “Try again” on failure.',
  interactions: 'Build a compact white settings panel with three rows for Stacks, Viewfinder and Pigment. Pair violet, orange and teal square icons with a title, a muted connection description and a right-aligned blue switch. Start on/off/on. Replace the description with “Disconnected” when off and persist each state locally.',
  report: 'Start with a centered “Render complete” pill with a sparkle and chevron. Toggle an animated disclosure card beneath it. Show Proof 07 and 2.4 s above four icon rows with right-aligned values for 14 visible layers, 128 passes, 2400 × 1600 resolution and sRGB. Rotate the chevron and keep hidden contents out of tab order.',
  format: 'Make an icon-labeled segmented switch for Raster and Vector. Slide the selected pill between choices. Animate the caption below from “PNG · 2,400 px” to “SVG” on selection. Expose the pressed state.',
  states: 'Arrange six compact status pills in two rows. Use Live, Syncing, Verified, Offline, Paused and Synced, each with its own circular icon and violet, blue, green, red, amber or gray tint. Fill the selected pill and stagger its letters by 24 ms. Only one is active at once.',
  brief: 'Build a dark split poster editor. Draw a grainy vermilion jazz poster with a saxophone, oversized cream headline and small event details on a 1200 × 1680 canvas. On the right, edit a 42-character title and multiline notes. Add swatch, lighting and type menus that redraw the poster immediately. Support copying the brief, saving locally with Ctrl/Cmd+Enter and exporting the poster as PNG. Show dirty and saved states.',
  pricing: 'Use a three-way sliding pill for Monthly, Quarterly and Yearly. Animate the price below to $15 per month, $42 per quarter or $144 per year. Show a small discount label of 7% for quarterly and 20% for yearly. Default to Monthly.',
  intake: 'Build a rounded project brief chat. Ask for the project type, deadline and name in sequence. Offer reply chips for the first two questions and allow a typed reply at every step. Append replies on the right, scroll the log to the latest message, ignore blanks, then show a summary and a local Save brief action. Include restart.',
  access: 'Place Guests, Editors and Owners tabs above a white permission panel with three labeled switches for reading notes, exporting files and managing a team. Start on Editors. Enable the first one, two or three permissions respectively by default. Keep changes independent by role and save them locally.',
  checklist: 'Create a white “Before you publish” card with four circular checks for crop, spelling, mobile layout and full-size backup. Animate a slim progress bar in 25% steps and update the numeric percentage. Persist changes locally and show Reset only at 100%.',
  edition: 'Make a compact three-step form for print title, edition size and paper stock. Show one labeled field, step count, previous and next arrows. Reject blank values and require a positive whole number for size. Preserve edits when stepping back. Show a final summary with a local save action, then reset.'
}
const glass = {
  tabs: 'Build a wide three-way pill with Dawn, Noon and Dusk. Slide a glass highlight under the active choice, support arrow keys and tint the room lighting to match.',
  slider: 'Use a large Brightness slider with a visible value, white thumb and filled track. Start at 85, range 30–130. Apply brightness as a percentage to the room alone as the user drags or presses arrow keys.',
  'slide-to-confirm': 'Build a 256 px pill track labeled “Slide to confirm” and a round arrow thumb. Capture the pointer, clamp travel and spring back on early release. At the end, show “Confirming” for 360 ms, then “Confirmed” for 1100 ms and reset. Provide keyboard confirmation. Dragging must never navigate.',
  button: 'Make a pill that toggles between “Add favorite” and “In favorites”. Animate a trailing star between outline and filled states. Expose aria-pressed and remember the choice locally.',
  switch: 'Pair a large iOS-style switch with “Night mode”. Slide the white thumb, change the track and toggle the room between warm and cool lighting. Clicking the label must also toggle it.',
  'action-button': 'Pair a “Try palette” capsule with a circular arrow. On activation show “Applying” for 550 ms, switch to the next room tint, show “Applied” for 1400 ms and reset. Guard against repeated clicks. No file downloads.',
  select: 'Place a small Light label above a glass combobox. Offer Dawn, Noon and Dusk. Mark the active option and update the selected text without tinting the room. Support arrows, Enter, Escape and click outside.',
  popover: 'Put a live color dot in an “Ink color” button. Open an anchored popover with the hex value and four selectable swatches in blue, coral, violet and green. Highlight the current swatch. Copy hex writes the selected value and closes the panel.',
  badge: 'Build a mountain pass pill with a small overlapping badge on the top right. Toggle Day pass and Night pass, switching the badge from Sun to Moon and changing the tint together. Persist the choice locally.',
  checkbox: 'Stack independent large square checkboxes for Sun and Film grain. Start both checked. Animate the check marks and maintain independent checked states. Toggle the room lighting and grain accordingly.',
  'button-group': 'Make a single capsule containing minus, percentage and plus buttons separated by hairlines. Update the zoom value in 25% steps from 100% to 300%. Disable the buttons at their limits. Clicking the number resets zoom.',
  'dropdown-menu': 'Build a Download pill with a chevron and an anchored keyboard-accessible menu for PNG image and JPEG image. Only export the painted canvas after a format is selected. Close on Escape or outside click.',
  search: 'Build a rounded search field with magnifier, clear action and a scrollable list grouped into Components and Designs. Filter while typing, highlight the keyboard selection and open its detail view on Enter or click. Provide an empty state and Escape to dismiss.',
  menu: 'Open a View options menu with a Film grain checkbox and a nested Light submenu for Dawn, Noon and Dusk. Reflect the selected options and update the light tint. Open the submenu to the right on desktop and below on narrow screens. Implement keyboard focus and Escape.',
  accordion: 'Build three contiguous rounded disclosure rows labeled Sky, Peaks and Texture. Rotate trailing chevrons and animate the height to show color, layer and grain details. Allow keyboard toggling and keep expanded content scrollable.',
  input: 'Pair an editable print title with a circular clear button and a small preview below. Start at Northern light. Show an unsaved hint during editing. Enter trims and saves, Escape restores the previous value. Announce empty input errors and save feedback.',
  dialog: 'Open a Rename print dialog with a focused title field prefilled from the current print. Trap focus, support Enter to save, disable blank submissions, discard edits on Cancel or Escape and return focus to the trigger. Update the visible caption on save.',
  toast: 'Add a Sample a color button. Cycle through #315EEF, #F27144, #873FEF and #22A885. Replace the prior toast with the sampled hex and a working Copy action. Announce the result without moving focus.',
  'date-reel': 'Arrange month, day and year in three vertical snapping wheels. Fade and tilt rows away from a highlighted center band. Support touch dragging, scrolling and arrow keys. Clamp dates for leap years and shorter months. Display the selected date below.',
  sweep: 'Add a Change light button with a sun icon. Reveal the next time of day through a soft moving wipe originating near the button’s left edge. Keep controls stationary. Switch instantly when reduced motion is enabled or transitions are unsupported.'
}

export function componentPrompt(slug, title) {
  if (slug === 'symbiote') return [
    'Add Symbiote to this site. Match the interactive demo at https://symbiote-omega.vercel.app/ using the MIT-licensed symbiote.js module from https://github.com/vishalx0707/symbiote. Keep the license notice.',
    'Center one round button on a plain white background. Size it with clamp(64px, 9vw, 76px). Use a single 2px outline and a moon icon in near-black. On press, switch to a sun icon. Keep the ring and icon white on a near-black disc above the animation during both spread and retreat, even when reversed. Return to black strokes only once the light theme settles.',
    'Call symbiote("#theme") on the button and style both themes using html[data-theme]. Preserve the original branching black tendrils and their motion. Let repeated presses reverse the animation. For a gallery preview, isolate it in its own iframe so only the preview changes.',
    'Use a native button with an accessible name, pressed state and visible keyboard focus. Respect reduced motion and test rapid taps on mobile and desktop.'
  ].join('\n\n')
  const spec = slug === 'sculpture'
    ? 'Build an auto-rotating Three.js glass sculpture with fine ribs that refract the room grid. ' + (shapes[title] || shapes['Tidal Loop']) + ' Sweep t from 0 to 2π. Add refractive highlights and a top glass toggle with a 0–100% tint slider starting at 32% blue. Zero means clear glass. Turning glass off restores solid color. Add drag and arrow-key rotation, play/pause, a color menu including silver, bookmark, PNG export and shuffle between six sculptural loops. Shuffle changes only geometry. Keep the palette, tint and background stable. Pause rendering offscreen and dispose of GPU resources on unmount.'
    : studies[slug] || glass[slug]
  const finish = glass[slug]
    ? 'Keep the glass transparent at the center, curve its rim and add a thin highlight, gentle blur and a soft contact shadow. Keep text crisp above the optical layer.'
    : 'Use compact sans-serif type, rounded controls, subtle shadows and clear focus and pressed states.'
  const room = 'Float the component inside a softly lit perspective grid room. Use a neutral back wall, shaded side walls and a floor starting 70% down the frame. Project fine lines toward a shared vanishing point at 50% across and 36% down. Add static monochrome grain, soft corner shading and a separate diffuse oval shadow on the floor. Match light and dark themes.'
  return ['Implement “' + title + '” as a reusable interactive component in the current project’s stack. Include a working example.', spec, room, finish, 'Use scoped styles and accessible labels. Support touch, keyboard and reduced motion. Test the main interaction and reset behavior on mobile and desktop.'].join('\n\n')
}

// Keep the text available on insecure origins and when clipboard permission is denied.
function manualCopy(text) {
  const dialog = document.createElement('dialog')
  dialog.className = 'prompt-dialog'
  dialog.setAttribute('aria-label', 'Copy prompt')
  dialog.innerHTML = '<form method="dialog"><strong>Select and copy the prompt</strong><button type="submit">Close</button></form><textarea aria-label="Agent prompt" readonly></textarea>'
  const field = dialog.querySelector('textarea')
  field.value = text
  document.body.append(dialog)
  dialog.addEventListener('close', () => dialog.remove(), {once:true})
  dialog.showModal()
  field.focus()
  field.select()
}

const timers = new WeakMap()
export async function copyPrompt(button, text) {
  const label = button.querySelector('[role=status]')
  clearTimeout(timers.get(button))
  label.textContent = 'Copy prompt'
  try {
    await navigator.clipboard.writeText(text)
    label.textContent = 'Copied'
    timers.set(button, setTimeout(() => { label.textContent = 'Copy prompt' }, 1800))
  } catch {
    manualCopy(text)
  }
}
