// The iOS 26 top "scroll edge effect", measured from Eliot's screenshots (iPhone, 402 pt wide, inset 62 pt):
// a blur that is ~4 pt down to 57 pt, then fades to nothing by ~96 pt, plus a darkening gradient that is
// opaque over the status bar and fades out by ~96 pt.
window.installIOSEdge = function () {
  const S = [[0, 4], [57, 4], [62, 1.9], [66, 1.6], [70, 1.25], [75, 0.9], [80, 0.7], [85, 0.5], [90, 0.3], [96, 0]];
  const sig = y => { for (let i = 1; i < S.length; i++) if (y <= S[i][0]) { const [a, b] = [S[i - 1], S[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return 0; };
  const A = [[0, 1], [56, 1], [61, 0.59], [66, 0.39], [71, 0.31], [76, 0.25], [81, 0.18], [86, 0.11], [91, 0.04], [96, 0]];
  const box = document.createElement("div"); box.id = "ios-edge";
  box.style.cssText = "position:fixed;left:0;right:0;top:0;height:100px;z-index:2147483647;pointer-events:none;";
  const H = 100, step = 2;
  for (let y = 0; y < 96; y += step) {
    const s = sig(y + step / 2); if (s <= 0.05) continue;
    const l = document.createElement("div");
    l.style.cssText = `position:absolute;inset:0;backdrop-filter:blur(${s}px);-webkit-backdrop-filter:blur(${s}px);` +
      `mask-image:linear-gradient(to bottom, transparent ${y}px, #000 ${y}px, #000 ${y + step}px, transparent ${y + step}px);` +
      `-webkit-mask-image:linear-gradient(to bottom, transparent ${y}px, #000 ${y}px, #000 ${y + step}px, transparent ${y + step}px);`;
    box.appendChild(l);
  }
  const t = document.createElement("div");
  t.style.cssText = "position:absolute;inset:0;background:linear-gradient(to bottom," + A.map(([y, a]) => `rgba(7,8,11,${a}) ${y}px`).join(",") + ");";
  box.appendChild(t);
  document.body.appendChild(box);
};
