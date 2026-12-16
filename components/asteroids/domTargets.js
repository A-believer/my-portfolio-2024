const ATOMIC_SELECTOR =
  "header nav li, button, a, input, textarea, select, label, .tech-chip, .logo-tile";

const CANDIDATE_SELECTOR = [
  "header nav li",
  "header a",
  "header button",
  'input:not([type="hidden"])',
  "textarea",
  "select",
  "button",
  "label",
  "a",
  "h1, h2, h3, h4, h5, h6",
  "p, blockquote, figcaption, code, pre, time",
  "img, svg",
  "li",
  ".tech-chip, .logo-tile",
  "footer a, footer p",
  "span, div",
].join(", ");

const SKIP_CONTAINER_SELECTOR =
  '[data-asteroids-ui="true"], nextjs-portal, [aria-live="polite"], [aria-hidden="true"]';

function hasDirectText(el) {
  for (let i = 0; i < el.childNodes.length; i++) {
    const node = el.childNodes[i];
    if (node.nodeType === 3 && node.textContent && node.textContent.trim().length > 0) {
      return true;
    }
  }
  return false;
}

function classifyTarget(el) {
  if (el.closest("header, nav")) {
    return { points: 60, kind: "NAV" };
  }
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "LABEL") {
    return { points: 75, kind: "FORM" };
  }
  if (tag === "BUTTON" || el.getAttribute("type") === "submit") {
    return { points: 75, kind: "BTN" };
  }
  if (/^H[1-6]$/.test(tag)) {
    return { points: 60, kind: "HEAD" };
  }
  if (tag === "IMG" || tag === "SVG" || el.classList.contains("logo-tile")) {
    return { points: 55, kind: "ICON" };
  }
  return { points: 40, kind: "DOM" };
}

export function scanShootableDomTargets(width, height, modifiedElsMap) {
  if (typeof document === "undefined" || !document.body) return [];

  const nodes = document.body.querySelectorAll(CANDIDATE_SELECTOR);
  const targets = [];
  const seen = new Set();
  const atomicRoots = new Set();

  // First pass: register atomic roots so inner spans/icons don't duplicate them
  nodes.forEach((el) => {
    if (el.closest(SKIP_CONTAINER_SELECTOR)) return;
    if (el.matches(ATOMIC_SELECTOR)) {
      atomicRoots.add(el);
    }
  });

  nodes.forEach((el) => {
    if (seen.has(el)) return;
    if (modifiedElsMap && modifiedElsMap.has(el)) return;
    if (el.closest(SKIP_CONTAINER_SELECTOR)) return;

    const tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "CANVAS" || tag === "NOSCRIPT") {
      return;
    }
    if (tag === "INPUT" && el.getAttribute("type") === "hidden") return;

    // Avoid duplicating children inside atomic targets (buttons, links, inputs, navbar items)
    let ancestor = el.parentElement;
    let insideAtomic = false;
    while (ancestor && ancestor !== document.body) {
      if (atomicRoots.has(ancestor)) {
        insideAtomic = true;
        break;
      }
      ancestor = ancestor.parentElement;
    }
    if (insideAtomic) return;

    // Avoid outer list wrappers that contain block/interactive targets
    if (
      tag === "LI" &&
      !el.closest("header nav") &&
      el.querySelector("h1, h2, h3, h4, p, a, button, input, textarea, select, form, img")
    ) {
      return;
    }

    // Only keep spans/divs that hold direct visible text and aren't inside copy elements
    if (tag === "SPAN" || tag === "DIV") {
      if (!hasDirectText(el)) return;
      if (el.closest("h1, h2, h3, h4, h5, h6, p, li, label, button, a")) return;
    }

    const rect = el.getBoundingClientRect();
    if (
      rect.width < 6 ||
      rect.height < 6 ||
      rect.width > width * 0.96 ||
      rect.height > 420 ||
      rect.bottom <= 2 ||
      rect.top >= height - 2 ||
      rect.right <= 2 ||
      rect.left >= width - 2
    ) {
      return;
    }

    const style = window.getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      parseFloat(style.opacity) === 0
    ) {
      return;
    }

    seen.add(el);
    const meta = classifyTarget(el);
    targets.push({
      el,
      alive: true,
      points: meta.points,
      kind: meta.kind,
      rect: {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
    });
  });

  return targets;
}

export function refreshTargetRects(targets) {
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (!t.alive || !t.el.isConnected) continue;
    const r = t.el.getBoundingClientRect();
    t.rect.left = r.left;
    t.rect.right = r.right;
    t.rect.top = r.top;
    t.rect.bottom = r.bottom;
    t.rect.width = r.width;
    t.rect.height = r.height;
  }
}

export function blastDomElement(el, modifiedElsMap) {
  if (!el || !el.style) return;
  if (modifiedElsMap && !modifiedElsMap.has(el)) {
    modifiedElsMap.set(el, {
      opacity: el.style.opacity,
      transform: el.style.transform,
      transition: el.style.transition,
      pointerEvents: el.style.pointerEvents,
      visibility: el.style.visibility,
    });
  }
  el.style.transition = "opacity 0.16s ease, transform 0.16s ease";
  el.style.opacity = "0";
  el.style.transform = "scale(0.82) rotate(2deg)";
  el.style.pointerEvents = "none";
}

export function restoreAllDomElements(modifiedElsMap) {
  if (!modifiedElsMap) return;
  modifiedElsMap.forEach((orig, el) => {
    if (!el || !el.style) return;
    el.style.opacity = orig.opacity;
    el.style.transform = orig.transform;
    el.style.transition = orig.transition;
    el.style.pointerEvents = orig.pointerEvents;
    el.style.visibility = orig.visibility;
  });
  modifiedElsMap.clear();
}
