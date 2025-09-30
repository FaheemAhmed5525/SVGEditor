// js/app.js
import { loadSVGToModel, modelToSVG, createEmptyModel } from "./model.js";
import { $, clientToSVG } from "./utils.js";

let diagram = null;   // JSON model (normalized coords)
let svgEl = null;     // <svg> element currently in the stage

const stage = $("#stage");
const statusbar = $("#statusbar");

// ---------- selection state ----------
let selectedId = null;

// ---------- drag state ----------
let drag = null; // { id, startSvg:{x,y}, startNorm:{x,y} }

function setStatus(msg) {
  if (statusbar) statusbar.textContent = msg;
  console.log("[status]", msg);
}

function renderFromModel(model) {
  svgEl = modelToSVG(model);
  stage.replaceChildren(svgEl);
  wireInteraction(); // make the new svg interactive
}

async function init() {
  try {
    const resp = await fetch("assets/starter.svg"); // NOTE: path is lowercase assets/
    if (!resp.ok) throw new Error(`Fetch failed: ${resp.status}`);
    const text = await resp.text();
    const doc = new DOMParser().parseFromString(text, "image/svg+xml");
    const incoming = doc.documentElement;

    diagram = loadSVGToModel(incoming);
    renderFromModel(diagram);
    setStatus("Loaded starter.svg ✔");
  } catch (err) {
    console.error(err);
    diagram = createEmptyModel();
    renderFromModel(diagram);
    setStatus("Created new empty diagram");
  }
}

// ---------------------------------------------------------------------------
// Selection helpers
// ---------------------------------------------------------------------------
function clearSelection() {
  selectedId = null;
  if (!svgEl) return;
  svgEl.querySelectorAll(".selected").forEach(n => n.classList.remove("selected"));
  setStatus("No selection");
}

function selectById(id) {
  if (!svgEl) return;
  svgEl.querySelectorAll(".selected").forEach(n => n.classList.remove("selected"));
  const el = svgEl.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (el) {
    el.classList.add("selected");
    selectedId = id;
    setStatus(`Selected: ${id} (${el.dataset?.type || el.tagName})`);
  }
}

function selectedNode() {
  if (!diagram || !selectedId) return null;
  return diagram.nodes.find(n => n.id === selectedId) || null;
}

// ---------------------------------------------------------------------------
// Drag helpers (move only if already selected)
// ---------------------------------------------------------------------------
function beginDrag(e, el) {
  // only start dragging if this element is already selected
  if (!el || el.dataset.id !== selectedId) return;

  const pt = clientToSVG(svgEl, e.clientX, e.clientY);
  const node = selectedNode();
  if (!node) return;

  drag = {
    id: selectedId,
    startSvg: pt,
    startNorm: { x: node.x, y: node.y } // normalized start
  };
  el.classList.add("dragging");
  svgEl.setPointerCapture?.(e.pointerId);
}

function doDrag(e) {
  if (!drag) return;

  const pt = clientToSVG(svgEl, e.clientX, e.clientY);
  const dxSvg = pt.x - drag.startSvg.x;
  const dySvg = pt.y - drag.startSvg.y;

  // convert dx/dy in SVG px -> normalized
  const dx = dxSvg / diagram.width;
  const dy = dySvg / diagram.height;

  // update the DOM element LIVE (no full re-render yet)
  const el = svgEl.querySelector(`[data-id="${CSS.escape(drag.id)}"]`);
  const node = selectedNode();
  if (!el || !node) return;

  const newXn = drag.startNorm.x + dx;
  const newYn = drag.startNorm.y + dy;

  // in-place apply based on type
  if (node.type === "rect" || node.type === "text") {
    el.setAttribute("x", newXn * diagram.width);
    el.setAttribute("y", newYn * diagram.height);
  } else if (node.type === "circle") {
    el.setAttribute("cx", newXn * diagram.width);
    el.setAttribute("cy", newYn * diagram.height);
  }

  setStatus(`Dragging ${drag.id}  dx:${(dxSvg|0)}, dy:${(dySvg|0)}`);
}

function endDrag(e) {
  if (!drag) return;

  const pt = clientToSVG(svgEl, e.clientX, e.clientY);
  const dxSvg = pt.x - drag.startSvg.x;
  const dySvg = pt.y - drag.startSvg.y;
  const dx = dxSvg / diagram.width;
  const dy = dySvg / diagram.height;

  // commit to model
  const node = selectedNode();
  if (node) {
    node.x = drag.startNorm.x + dx;
    node.y = drag.startNorm.y + dy;
  }

  // clean up state
  const el = svgEl.querySelector(`[data-id="${CSS.escape(drag.id)}"]`);
  el?.classList.remove("dragging");
  svgEl.releasePointerCapture?.(e.pointerId);
  drag = null;

  // optional: re-render (keeps DOM/model in sync if other props depend on x/y)
  renderFromModel(diagram);
  // keep selection after re-render
  if (selectedId) selectById(selectedId);

  setStatus("Drag committed");
}

// ---------------------------------------------------------------------------
// Wire clicks (select) + background click + drag
// ---------------------------------------------------------------------------
function wireInteraction() {
  // Click/touch -> select; background click -> clear
  svgEl.addEventListener("pointerdown", (e) => {
    // Left click / primary touch only
    if (e.button !== 0) return;

    const targetWithId = e.target.closest("[data-id]");
    if (targetWithId) {
      const id = targetWithId.dataset.id;

      // If not selected yet, select only (do not start drag)
      if (selectedId !== id) {
        selectById(id);
        return; // drag requires element to be selected first
      }

      // Already selected -> begin drag
      beginDrag(e, targetWithId);
    } else {
      // background click
      clearSelection();
    }
  });

  svgEl.addEventListener("pointermove", (e) => {
    if (drag) {
      e.preventDefault();
      doDrag(e);
    }
  });

  svgEl.addEventListener("pointerup", (e) => {
    if (drag) {
      e.preventDefault();
      endDrag(e);
    }
  });
}

// ---------------------------------------------------------------------------
// Minimal menu example (kept from before, extend later)
// ---------------------------------------------------------------------------
document.body.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === "file:new") {
    diagram = createEmptyModel();
    renderFromModel(diagram);
    clearSelection();
    setStatus("New diagram");
  }
});

// boot
init();
