// js/model.js
export function createEmptyModel(width=1600, height=900) {
  return { id: crypto.randomUUID(), width, height, nodes: [] };
}

export function loadSVGToModel(svgEl) {
  const width = +svgEl.getAttribute("width") || 1600;
  const height = +svgEl.getAttribute("height") || 900;
  const model = { id: crypto.randomUUID(), width, height, nodes: [] };

  svgEl.querySelectorAll("rect, text, circle").forEach(el => {
    const node = {
      id: el.id || crypto.randomUUID(),
      type: el.tagName,
      x: (+el.getAttribute("x") || 0) / width,
      y: (+el.getAttribute("y") || 0) / height
    };

    if (el.tagName === "rect") {
      node.w = (+el.getAttribute("width") || 0) / width;
      node.h = (+el.getAttribute("height") || 0) / height;
      node.fill = el.getAttribute("fill") || "#fff";
    }

    if (el.tagName === "text") {
      node.textContent = el.textContent;
    }

    if (el.tagName === "circle") {
      node.r = (+el.getAttribute("r") || 0) / Math.min(width, height);
      node.fill = el.getAttribute("fill") || "#fff";
    }

    model.nodes.push(node);
  });

  return model;
}

export function modelToSVG(model) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", model.width);
  svg.setAttribute("height", model.height);

  model.nodes.forEach(node => {
    const el = document.createElementNS(ns, node.type);
    el.setAttribute("id", node.id);
    el.dataset.id = node.id;           
    el.dataset.type = node.type; 

    if (node.type === "rect") {
      el.setAttribute("x", node.x * model.width);
      el.setAttribute("y", node.y * model.height);
      el.setAttribute("width", node.w * model.width);
      el.setAttribute("height", node.h * model.height);
      el.setAttribute("fill", node.fill);
    }

    if (node.type === "text") {
      el.setAttribute("x", node.x * model.width);
      el.setAttribute("y", node.y * model.height);
      el.textContent = node.textContent || "";
    }

    if (node.type === "circle") {
      el.setAttribute("cx", node.x * model.width);
      el.setAttribute("cy", node.y * model.height);
      el.setAttribute("r", node.r * Math.min(model.width, model.height));
      el.setAttribute("fill", node.fill);
    }

    console.log("Rendering node", node);

    svg.appendChild(el);
  });

  return svg;
}
