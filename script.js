// ==========================================
// COLOR MIXER
// ==========================================

const color1 = document.getElementById("color1");
const color2 = document.getElementById("color2");
const amount = document.getElementById("amount");

const result = document.getElementById("result");
const resultHex = document.getElementById("resultHex");
const resultRGB = document.getElementById("resultRGB");

function hexToRGB(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}

function toHex(value) {
  return Math.round(value).toString(16).padStart(2, "0").toUpperCase();
}

// Mix two colors
function mixTwoColors(a, b) {
  const c1 = hexToRGB(a);
  const c2 = hexToRGB(b);

  return (
    "#" +
    toHex((c1.r + c2.r) / 2) +
    toHex((c1.g + c2.g) / 2) +
    toHex((c1.b + c2.b) / 2)
  );
}

function mixColors() {
  const c1 = hexToRGB(color1.value);
  const c2 = hexToRGB(color2.value);

  const ratio = Number(amount.value) / 100;

  const r = c1.r * ratio + c2.r * (1 - ratio);
  const g = c1.g * ratio + c2.g * (1 - ratio);
  const b = c1.b * ratio + c2.b * (1 - ratio);

  const hex = "#" + toHex(r) + toHex(g) + toHex(b);

  result.style.backgroundColor = hex;
  resultHex.textContent = hex;

  resultRGB.textContent = `RGB: ${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}`;

  document.getElementById("percentage").textContent = amount.value;
  document.getElementById("hex1").textContent = color1.value.toUpperCase();
  document.getElementById("hex2").textContent = color2.value.toUpperCase();
}

color1.addEventListener("input", mixColors);
color2.addEventListener("input", mixColors);
amount.addEventListener("input", mixColors);

document.getElementById("copyBtn").addEventListener("click", () => {
  navigator.clipboard
    .writeText(resultHex.textContent)
    .then(() => alert("Color copied!"))
    .catch(() => alert("Could not copy color."));
});

document.getElementById("randomBtn").addEventListener("click", () => {
  const random = () =>
    "#" +
    Math.floor(Math.random() * 16777216)
      .toString(16)
      .padStart(6, "0");

  color1.value = random();
  color2.value = random();
  mixColors();
});

mixColors();

// ==========================================
// PLAYGROUND
// ==========================================

const palette = document.getElementById("colorPalette");
const canvas = document.getElementById("canvas");
const blobLayer = document.getElementById("blobLayer");

const clearButton = document.getElementById("clearCanvas");

let activeCircle = null;
let preview = null;
let currentColor = null;

let offsetX = 0;
let offsetY = 0;

// ==========================================
// CREATE CIRCLE
// ==========================================

function createCircle(color, x, y, size = 75) {
  const circle = document.createElement("div");

  circle.className = "color-circle";

  circle.dataset.color = color;
  circle.dataset.size = size;

  circle.style.backgroundColor = color;
  circle.style.width = size + "px";
  circle.style.height = size + "px";

  circle.style.left = x + "px";
  circle.style.top = y + "px";

  blobLayer.appendChild(circle);

  const hint = canvas.querySelector(".canvas-hint");
  if (hint) hint.style.display = "none";

  return circle;
}

// ==========================================
// DRAG FROM COLOR PALETTE
// ==========================================

palette.addEventListener("pointerdown", (e) => {
  const swatch = e.target.closest(".palette-color");

  if (!swatch) return;

  e.preventDefault();

  currentColor = swatch.dataset.color;

  preview = document.createElement("div");
  preview.className = "color-circle";

  preview.style.position = "fixed";
  preview.style.width = "75px";
  preview.style.height = "75px";
  preview.style.left = e.clientX + "px";
  preview.style.top = e.clientY + "px";
  preview.style.backgroundColor = currentColor;
  preview.style.pointerEvents = "none";
  preview.style.zIndex = "99999";

  document.body.appendChild(preview);

  startListeners();
});

// ==========================================
// DRAG EXISTING CIRCLES
// ==========================================

blobLayer.addEventListener("pointerdown", (e) => {
  const circle = e.target.closest(".color-circle");

  if (!circle) return;

  e.preventDefault();

  activeCircle = circle;
  currentColor = circle.dataset.color;

  const rect = circle.getBoundingClientRect();

  offsetX = e.clientX - (rect.left + rect.width / 2);
  offsetY = e.clientY - (rect.top + rect.height / 2);

  circle.style.zIndex = "100";

  startListeners();
});

function startListeners() {
  window.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", cancelDrag);
}

// ==========================================
// MOVE CIRCLE
// ==========================================

function moveDrag(e) {
  if (!currentColor) return;

  if (activeCircle) {
    const rect = canvas.getBoundingClientRect();

    activeCircle.style.left = e.clientX - rect.left - offsetX + "px";

    activeCircle.style.top = e.clientY - rect.top - offsetY + "px";
  } else if (preview) {
    preview.style.left = e.clientX + "px";
    preview.style.top = e.clientY + "px";
  }
}

// ==========================================
// REAL COLOR MERGING
// ==========================================

function mergeCircles(circle) {
  let changed = true;

  while (changed) {
    changed = false;

    const rect = canvas.getBoundingClientRect();

    const x1 = parseFloat(circle.style.left);
    const y1 = parseFloat(circle.style.top);
    const size1 = Number(circle.dataset.size);

    const circles = [...blobLayer.querySelectorAll(".color-circle")];

    for (const other of circles) {
      if (other === circle) continue;

      const x2 = parseFloat(other.style.left);
      const y2 = parseFloat(other.style.top);
      const size2 = Number(other.dataset.size);

      const distance = Math.hypot(x1 - x2, y1 - y2);

      // Check whether the circles touch
      if (distance <= (size1 + size2) / 2) {
        const colorA = hexToRGB(circle.dataset.color);
        const colorB = hexToRGB(other.dataset.color);

        // Mix according to circle area
        const weightA = size1 * size1;
        const weightB = size2 * size2;
        const total = weightA + weightB;

        const newColor =
          "#" +
          toHex((colorA.r * weightA + colorB.r * weightB) / total) +
          toHex((colorA.g * weightA + colorB.g * weightB) / total) +
          toHex((colorA.b * weightA + colorB.b * weightB) / total);

        // New circle position
        const newX = (x1 * weightA + x2 * weightB) / total;

        const newY = (y1 * weightA + y2 * weightB) / total;

        // New circle size
        const newSize = Math.min(140, Math.sqrt(weightA + weightB));

        // Remove old circles
        circle.remove();
        other.remove();

        // Create the actual mixed color
        circle = createCircle(newColor, newX, newY, newSize);

        changed = true;
        break;
      }
    }
  }

  return circle;
}

// ==========================================
// RELEASE CIRCLE
// ==========================================

function endDrag(e) {
  if (!currentColor) return;

  const rect = canvas.getBoundingClientRect();

  if (activeCircle) {
    const circle = activeCircle;

    const size = Number(circle.dataset.size);
    const x = parseFloat(circle.style.left);
    const y = parseFloat(circle.style.top);

    // Keep circle inside playground
    circle.style.left =
      Math.max(size / 2, Math.min(rect.width - size / 2, x)) + "px";

    circle.style.top =
      Math.max(size / 2, Math.min(rect.height - size / 2, y)) + "px";

    circle.style.zIndex = "1";

    // MERGE COLORS!
    mergeCircles(circle);
  } else if (preview) {
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;

    if (inside) {
      createCircle(currentColor, e.clientX - rect.left, e.clientY - rect.top);
    }

    preview.remove();
    preview = null;
  }

  resetDrag();
}

// ==========================================
// CANCEL DRAGGING
// ==========================================

function cancelDrag() {
  if (preview) preview.remove();

  if (activeCircle) {
    activeCircle.style.zIndex = "1";
  }

  resetDrag();
}

function resetDrag() {
  activeCircle = null;
  preview = null;
  currentColor = null;

  window.removeEventListener("pointermove", moveDrag);
  window.removeEventListener("pointerup", endDrag);
  window.removeEventListener("pointercancel", cancelDrag);
}

// ==========================================
// CLEAR PLAYGROUND
// ==========================================

clearButton.addEventListener("click", () => {
  blobLayer.querySelectorAll(".color-circle").forEach((circle) => {
    circle.remove();
  });

  const hint = canvas.querySelector(".canvas-hint");

  if (hint) hint.style.display = "block";
});
