// JS/app.js
import { loadSVGToModel, modelToSVG, createEmptyModel } from "./model.js";
import { $ } from "./utils.js";

let diagram = null;
let svgEl = null;

const stage = $("#stage");
const statusbar = $("#statusbar");

// Toggle to test rendering without fetching a file
const TEST_MODE = false;

function setStatus(msg) {
  console.log("[status]", msg);
  if (statusbar) statusbar.textContent = msg;
}

function renderFromModel(model) {
  svgEl = modelToSVG(model);
  stage.replaceChildren(svgEl);
}

async function loadStarterFromAssets() {
  // NOTE: folder is "assets", not "Assets"
  const resp = await fetch("Assets/starter.svg");
  if (!resp.ok) throw new Error(`Failed to fetch starter.svg: ${resp.status}`);
  const text = await resp.text();
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const incoming = doc.documentElement;

  diagram = loadSVGToModel(incoming);
  console.log("[model after load]", diagram);
  renderFromModel(diagram);
  setStatus("Loaded starter.svg ✔");
}

async function init() {
  try {
    if (TEST_MODE) {
      // Minimal sanity test to verify pipeline
      const testModel = {
        id: "demo",
        width: 800,
        height: 600,
        nodes: [
          { id:"r1", type:"rect",   x:0.1, y:0.1, w:0.3, h:0.2, fill:"#93c5fd", stroke:"#000", strokeWidth:2 },
          { id:"c1", type:"circle", x:0.7, y:0.5, r:0.1,          fill:"#86efac", stroke:"#000", strokeWidth:2 },
          { id:"t1", type:"text",   x:0.3, y:0.6, textContent:"Hello", fill:"#000", fontSize:24 }
        ]
      };
      diagram = testModel;
      renderFromModel(diagram);
      setStatus("Rendered TEST_MODE model ✔");
    } else {
      await loadStarterFromAssets();
    }
  } catch (err) {
    console.error(err);
    diagram = createEmptyModel();
    renderFromModel(diagram);
    setStatus("Created new empty diagram");
  }
}

// Example: handle menu clicks (extend later)
document.body.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === "file:new") {
    diagram = createEmptyModel();
    renderFromModel(diagram);
    setStatus("New diagram");
  }
  // add more actions here...
});

init();
