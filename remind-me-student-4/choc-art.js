/* The student's chocolate bar, drawn as SVG (no brand logo).
   Matches their sketch: a bar with a grid of squares, leaning to the right,
   sliding up out of an open wrapper with a curved top edge.
   Used by the app (window.chocSVG) and by make-icon.js (require). */
(function (root) {
  "use strict";
  function chocSVG(id, label) {
    const p = "cb" + (id || "x");                  // unique gradient ids per drawing
    const cols = 4, rows = 7, x = 58, y = 14, w = 92, h = 176;
    const cw = w / cols, rh = h / rows;
    let squares = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const sx = (x + c * cw + 3).toFixed(1), sy = (y + r * rh + 3).toFixed(1);
        squares += `<rect x="${sx}" y="${sy}" width="${(cw - 6).toFixed(1)}" height="${(rh - 6).toFixed(1)}" rx="3" fill="url(#${p}s)"/>` +
          `<path d="M${(+sx + 3).toFixed(1)} ${(+sy + rh - 10).toFixed(1)}V${(+sy + 3).toFixed(1)}H${(+sx + cw - 10).toFixed(1)}" stroke="#c7814f" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>`;
      }
    }
    const aria = label ? `role="img" aria-label="${label}"` : `aria-hidden="true" focusable="false"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" ${aria}>
<defs>
<linearGradient id="${p}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a63e0"/><stop offset="1" stop-color="#5b2499"/></linearGradient>
<linearGradient id="${p}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e3a1f"/><stop offset="1" stop-color="#4a2512"/></linearGradient>
<linearGradient id="${p}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9c5832"/><stop offset="1" stop-color="#6d3a1c"/></linearGradient>
</defs>
<ellipse cx="100" cy="212" rx="74" ry="6" fill="#000" opacity=".28"/>
<path d="M24 112Q100 88 176 112L176 124L24 124Z" fill="#35115f"/>
<g transform="translate(14 0) skewX(-10)">
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="url(#${p}b)"/>${squares}
</g>
<path d="M24 112Q100 134 176 112L170 206Q100 214 30 206Z" fill="url(#${p}w)"/>
<path d="M24 112Q100 134 176 112" stroke="#d9c2ff" stroke-width="4" stroke-linecap="round" fill="none"/>
<path d="M34 164Q100 182 166 164" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".18"/>
<path d="M44 140Q60 146 72 146" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".35"/>
</svg>`;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = chocSVG;
  else root.chocSVG = chocSVG;
})(this);
