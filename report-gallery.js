(() => {
  const ROTATION_MS = 4000;
  const gallery = document.getElementById("report-gallery");
  if (!gallery) return;
  const slides = Array.from(gallery.querySelectorAll(".gallery-slide"));
  const controls = gallery.querySelector(".gallery-controls");
  const next = document.getElementById("report-next");
  const prev = document.getElementById("report-prev");
  const toggle = document.getElementById("report-toggle");
  const position = document.getElementById("report-position");
  const note = document.getElementById("report-rotation-note");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0, timer = null, paused = reduced.matches, interacting = false, hoveredByMouse = false;
  function render(manual = false) {
    slides.forEach((s, i) => { s.hidden = i !== index; });
    position.setAttribute("aria-live", manual ? "polite" : "off");
    position.textContent = (index + 1) + " of " + slides.length;
    toggle.textContent = paused ? "Start rotation" : "Pause rotation";
    toggle.setAttribute("aria-pressed", String(paused));
  }
  function schedule() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    if (note) {
      note.hidden = false;
      note.textContent = paused ? (reduced.matches ? "Rotation is paused for reduced motion. Use Next or Start rotation." : "Rotation paused. Choose Start rotation to resume.") : interacting ? "Rotation is paused while you interact with the gallery." : document.hidden ? "Rotation is paused while this tab is hidden." : `Reports rotate automatically every ${ROTATION_MS / 1000} seconds.`;
    }
    if (!paused && !interacting && !document.hidden) timer = setInterval(() => { index = (index + 1) % slides.length; render(); }, ROTATION_MS);
  }
  function updateInteraction() {
    const interactingNow = hoveredByMouse || !!gallery.querySelector(":focus-visible");
    if (interactingNow !== interacting) {
      interacting = interactingNow;
      schedule();
    }
  }
  function manual(delta) {
    index = (index + delta + slides.length) % slides.length;
    render(true); schedule();
  }
  if (slides.length < 2) return;
  controls.hidden = false; render(); schedule();
  next.addEventListener("click", () => manual(1));
  prev.addEventListener("click", () => manual(-1));
  toggle.addEventListener("click", () => { paused = !paused; render(true); schedule(); });
  gallery.addEventListener("focusin", updateInteraction);
  gallery.addEventListener("focusout", () => setTimeout(updateInteraction, 0));
  gallery.addEventListener("pointerenter", e => {
    if (e.pointerType !== "mouse") return;
    hoveredByMouse = true;
    updateInteraction();
  });
  gallery.addEventListener("pointerleave", e => {
    if (e.pointerType !== "mouse") return;
    hoveredByMouse = false;
    updateInteraction();
  });
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", e => { if (e.matches) { paused = true; render(); schedule(); } });
})();
