const out = {}; for (const id of (window.ONLY || Object.keys(SC).join()).split(',')) { const L = { b: layer(), a: layer(), g: layer() }; SC[id](L.b, L.a, L.g); for (const k in L) out[`${id}-${k}.png`] = L[k].canvas.toDataURL(); }
return out;
