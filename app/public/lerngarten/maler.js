// Zwei Maler mit denselben Befehlen: „gl“ zeichnet mit der Grafikkarte in wenigen Schüben, „flach“ mit Canvas 2D (Rückfall und 4K-Foto).
// Befehle: beginn, bild, oval, schein, tagEnde (ab hier ohne Nachtfärbung), ende. Alle Maße sind Zielpixel.
window.Maler = (() => {
  const A = { halb: false }; // halb: Bilder in halber Größe auf die Grafikkarte (kleine Vorschau)
  const farben = new Map(), rgb = (f) => { let c = farben.get(f); if (!c) farben.set(f, (c = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16) / 255))); return c; };
  /** Eine Bildquelle: geladenes Bild oder selbst gemaltes Canvas. tex gehört dem GL-Maler, stufen dem flachen. */
  // Für die Grafikkarte wird das Bild außerhalb des Hauptfadens entschlüsselt. Direkt aus dem <img> stockt es jedes Mal rund 10 ms.
  const vorbereiten = (q) => { if (q.bm || q.wartet) return null; q.wartet = true; const los = (b) => { q.bm = b; q.wartet = false; }; if (!(q.q instanceof HTMLImageElement) || !window.createImageBitmap) { los(q.q); return Promise.resolve(); } const ganz = () => createImageBitmap(q.q).then(los, () => los(q.q)); return A.halb && !q.ganz && q.w > 200 ? createImageBitmap(q.q, { resizeWidth: Math.round(q.w / 2), resizeHeight: Math.round(q.h / 2), resizeQuality: 'high' }).then(los, ganz) : ganz(); };
  const quelle = (q) => ({ q, w: q.naturalWidth || q.width, h: q.naturalHeight || q.height, tex: null, bm: null, wartet: false, stufen: null, seit: 0, zuletzt: 0 });

  // ---------- Grafikkarte ----------
  const PLAETZE = 16, MAX = 2048, FELD = 7; // Texturen je Schub, Rechtecke je Schub, Werte je Ecke
  const wahl = (a, b) => (b - a === 1 ? `return texture(T[${a}],p,-.5);` : `if(s<${(a + b) / 2}.){${wahl(a, (a + b) / 2)}}else{${wahl((a + b) / 2, b)}}`);
  const ECKE = `#version 300 es
layout(location=0) in vec2 o; layout(location=1) in vec2 p; layout(location=2) in vec4 f; layout(location=3) in vec2 a; uniform vec2 g; out vec2 vp; out vec4 vf; flat out vec2 va;
void main(){ gl_Position=vec4(o.x*g.x-1.,1.-o.y*g.y,0.,1.); vp=p; vf=f; va=a; }`;
  // a.x: 0 bis 15 = Textur, -1 = Oval (a.y > 0: nur der Rand, so breit), -2 = weicher Schein
  const PUNKT = `#version 300 es
precision highp float; uniform sampler2D T[${PLAETZE}]; uniform vec3 ton; in vec2 vp; in vec4 vf; flat in vec2 va; out vec4 aus;
vec4 hole(float s, vec2 p){ ${wahl(0, PLAETZE)} }
void main(){ vec4 c; if(va.x>-.5) c=hole(va.x,vp)*vf; else { float d=length(vp); if(va.x<-1.5) c=vf*max(0.,1.-d); else { float n=max(length(vec2(dFdx(d),dFdy(d))),1e-6), r=(d-1.)/n; c=vf*clamp(va.y>0.?va.y*.5-abs(r)+.5:.5-r,0.,1.); } } aus=vec4(c.rgb*ton,c.a); }`;

  function gl(cv, immer) {
    const G = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !immer });
    if (!G) return null; const wer = G.getExtension('WEBGL_debug_renderer_info'); if (!immer && wer && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(G.getParameter(wer.UNMASKED_RENDERER_WEBGL))) return null; // nachgeahmte Grafikkarte: Canvas 2D ist schneller
    const daten = new ArrayBuffer(MAX * 4 * FELD * 4), F = new Float32Array(daten), U = new Uint32Array(daten), texte = new Array(PLAETZE), alle = new Set();
    let n = 0, belegt = 0, ug, uton, b = 0, h = 0, ox = 0, oy = 0, nr = 0, budget = 0, jetzt = 0; const M = { art: 'gl', verloren: false, schuebe: 0, rest: 0, hochgeladen: 0 };
    function einrichten() {
      const P = G.createProgram(); for (const [t, s] of [[G.VERTEX_SHADER, ECKE], [G.FRAGMENT_SHADER, PUNKT]]) { const x = G.createShader(t); G.shaderSource(x, s); G.compileShader(x); G.attachShader(P, x); }
      G.linkProgram(P); if (!G.getProgramParameter(P, G.LINK_STATUS)) return false; G.useProgram(P); ug = G.getUniformLocation(P, 'g'); uton = G.getUniformLocation(P, 'ton'); G.uniform1iv(G.getUniformLocation(P, 'T'), Array.from({ length: PLAETZE }, (_, i) => i));
      const ix = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) ix.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
      G.bindBuffer(G.ELEMENT_ARRAY_BUFFER, G.createBuffer()); G.bufferData(G.ELEMENT_ARRAY_BUFFER, ix, G.STATIC_DRAW); G.bindBuffer(G.ARRAY_BUFFER, G.createBuffer()); G.bufferData(G.ARRAY_BUFFER, daten.byteLength, G.DYNAMIC_DRAW);
      [[2, G.FLOAT, 0], [2, G.FLOAT, 8], [4, G.UNSIGNED_BYTE, 16], [2, G.FLOAT, 20]].forEach(([g, t, o], i) => { G.enableVertexAttribArray(i); G.vertexAttribPointer(i, g, t, t === G.UNSIGNED_BYTE, FELD * 4, o); });
      G.enable(G.BLEND); G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA); G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); G.clearColor(.3725, .6431, .2627, 1);
      const leer = G.createTexture(); G.bindTexture(G.TEXTURE_2D, leer); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, 1, 1, 0, G.RGBA, G.UNSIGNED_BYTE, new Uint8Array(4)); for (let i = 0; i < PLAETZE; i++) { G.activeTexture(G.TEXTURE0 + i); G.bindTexture(G.TEXTURE_2D, leer); }
      return true;
    }
    if (!einrichten()) return null;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); M.verloren = true; M.beiVerlust?.(); });
    cv.addEventListener('webglcontextrestored', () => { alle.forEach((q) => { q.tex = null; }); alle.clear(); if (einrichten()) { M.verloren = false; M.beiRueckkehr?.(); } });
    const schub = () => { if (n) { G.bufferSubData(G.ARRAY_BUFFER, 0, F, 0, n * 4 * FELD); G.drawElements(G.TRIANGLES, n * 6, G.UNSIGNED_SHORT, 0); M.schuebe++; } n = 0; belegt = 0; };
    function hochladen(q) {
      const a = performance.now(); schub(); G.activeTexture(G.TEXTURE0); q.tex = G.createTexture(); G.bindTexture(G.TEXTURE_2D, q.tex); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, G.RGBA, G.UNSIGNED_BYTE, q.bm); q.bm.close?.(); q.bm = null; G.generateMipmap(G.TEXTURE_2D);
      G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE);
      alle.add(q); q.seit = jetzt; M.hochgeladen++; budget -= performance.now() - a + 1;
    }
    const byte = (r, g, bl, a) => ((a * 255 + .5) << 24 | (bl * 255 + .5) << 16 | (g * 255 + .5) << 8 | (r * 255 + .5)) >>> 0;
    // Vier Ecken: Ursprung (x, y), eigene Koordinaten (x0..x1, y0..y1), Matrix (a b c d) wie bei Canvas.
    function viereck(x, y, x0, y0, x1, y1, a, bb, c, d, u0, v0, u1, v1, f, s, p) {
      if (n === MAX) schub(); let o = n++ * 4 * FELD; x += ox; y += oy;
      for (let i = 0; i < 4; i++) { const X = i & 1 ? x1 : x0, Y = i & 2 ? y1 : y0; F[o] = x + a * X + c * Y; F[o + 1] = y + bb * X + d * Y; F[o + 2] = i & 1 ? u1 : u0; F[o + 3] = i & 2 ? v1 : v0; U[o + 4] = f; F[o + 5] = s; F[o + 6] = p; o += FELD; }
    }
    return Object.assign(M, {
      /** ton: Nachtfärbung [r, g, b] oder null. zeit: Millisekunden. viel: beim Öffnen darf das Hochladen länger dauern. */
      beginn(B, H, dx, dy, ton, zeit, viel) { b = B; h = H; ox = dx; oy = dy; nr++; jetzt = zeit; budget = viel ? 60 : 4; M.schuebe = 0; M.rest = 0; G.viewport(0, 0, b, h); G.uniform2f(ug, 2 / b, 2 / h); const t = ton || [1, 1, 1]; G.uniform3f(uton, t[0], t[1], t[2]); if (ton) G.clearColor(.3725 * t[0], .6431 * t[1], .2627 * t[2], 1); else G.clearColor(.3725, .6431, .2627, 1); G.clear(G.COLOR_BUFFER_BIT); },
      /** Gibt die Deckkraft zurück, mit der das Bild gerade erscheint (0 = noch nicht da). Nachgekommene Bilder blenden sanft ein. */
      bild(q, sx, sy, sw, sh, x, y, x0, y0, x1, y1, a = 1, bb = 0, c = 0, d = 1, alpha = 1, sofort = false) {
        if (!q.tex) { if (!q.bm) { const w = vorbereiten(q); if (q.bm === null) { w?.then(() => M.beiBild?.()); M.rest++; return 0; } } if (budget <= 0) { M.rest++; return 0; } hochladen(q); if (sofort) q.seit = -1e9; }
        q.zuletzt = nr; const k = Math.min(1, (jetzt - q.seit + 16) / 240); if (k < 1) M.rest++;
        let s = 0; while (s < belegt && texte[s] !== q) s++; if (s === belegt) { if (s === PLAETZE) { schub(); s = 0; } texte[s] = q; belegt = s + 1; G.activeTexture(G.TEXTURE0 + s); G.bindTexture(G.TEXTURE_2D, q.tex); }
        const al = alpha * k; viereck(x, y, x0, y0, x1, y1, a, bb, c, d, sx / q.w, sy / q.h, (sx + sw) / q.w, (sy + sh) / q.h, byte(al, al, al, al), s, 0); return k;
      },
      /** Ellipse. rand > 0: nur der Rand. halb: nur die obere Hälfte. leicht: hellt auf, statt zu decken. */
      oval(x, y, rx, ry, farbe, alpha, rand = 0, dreh = 0, halb = false) { const [r, g, bl] = rgb(farbe), e = rand / 2 + 1.5, u1 = 1 + e / Math.max(rx, .01), v1 = 1 + e / Math.max(ry, .01), co = Math.cos(dreh), si = Math.sin(dreh); viereck(x, y, -rx * u1, -ry * v1, rx * u1, halb ? 0 : ry * v1, co, si, -si, co, -u1, -v1, u1, halb ? 0 : v1, byte(r * alpha, g * alpha, bl * alpha, alpha), -1, rand); },
      schein(x, y, rx, ry, farbe, alpha, leicht) { const [r, g, bl] = rgb(farbe); viereck(x, y, -rx, -ry, rx, ry, 1, 0, 0, 1, -1, -1, 1, 1, byte(r * alpha, g * alpha, bl * alpha, leicht ? 0 : alpha), -2, 0); },
      tagEnde() { schub(); G.uniform3f(uton, 1, 1, 1); },
      ende() { schub(); },
      /** Gibt Texturen frei, die lange nicht gebraucht wurden. */
      raeume(liste, behalten) { const da = liste.filter((q) => q.tex && q.zuletzt !== nr).sort((p, q) => q.zuletzt - p.zuletzt); for (const q of da.slice(behalten)) { G.deleteTexture(q.tex); q.tex = null; alle.delete(q); } },
      texturen: () => ({ zahl: alle.size, mb: [...alle].reduce((s, q) => s + q.w * q.h * 4 * 4 / 3, 0) / 1048576 }), verliere: () => G.getExtension('WEBGL_lose_context'),
    });
  }

  // ---------- Canvas 2D ----------
  function halbiere(q) { const r = [q.q]; let v = q.q, b = q.w, h = q.h; for (let k = 0; k < 3 && b > 60; k++) { const c = document.createElement('canvas'); c.width = b = Math.ceil(b / 2); c.height = h = Math.ceil(h / 2); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(v, 0, 0, b, h); r.push(c); v = c; } return r; }
  function flach(c, fein) {
    let b = 0, h = 0, ox = 0, oy = 0, ton = null, jetzt = 0; const css = (f, a) => { const [r, g, bl] = rgb(f); return `rgba(${r * 255},${g * 255},${bl * 255},${a})`; }, scheine = new Map();
    const M = { art: 'flach', verloren: false, schuebe: 0, rest: 0,
      beginn(B, H, dx, dy, t, zeit) { b = B; h = H; ox = dx; oy = dy; ton = t; jetzt = zeit; M.rest = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = fein ? 'high' : 'low'; c.fillStyle = '#5fa443'; c.fillRect(0, 0, b, h); },
      bild(q, sx, sy, sw, sh, x, y, x0, y0, x1, y1, a = 1, bb = 0, cc = 0, d = 1, alpha = 1, sofort = false) {
        if (!q.stufen) { q.stufen = q.ganz ? [q.q] : halbiere(q); if (!q.seit) q.seit = sofort ? -1e9 : jetzt; } const k = fein ? 1 : Math.min(1, (jetzt - q.seit + 16) / 240); if (k < 1) M.rest++;
        const s = (x1 - x0) / sw; let i = 0; while (i < q.stufen.length - 1 && s * (1 << i) < .5) i++; const st = q.stufen[i], f = (st.naturalWidth || st.width) / q.w; c.setTransform(a, bb, cc, d, x + ox, y + oy); c.globalAlpha = alpha * k; c.drawImage(st, sx * f, sy * f, sw * f, sh * f, x0, y0, x1 - x0, y1 - y0); c.globalAlpha = 1; return k;
      },
      oval(x, y, rx, ry, farbe, alpha, rand = 0, dreh = 0, halb = false) { c.setTransform(1, 0, 0, 1, ox, oy); c.beginPath(); c.ellipse(x, y, rx, ry, dreh, halb ? Math.PI : 0, Math.PI * 2); if (rand) { c.lineWidth = rand; c.strokeStyle = css(farbe, alpha); c.stroke(); } else { c.fillStyle = css(farbe, alpha); c.fill(); } },
      schein(x, y, rx, ry, farbe, alpha, leicht) { let s = scheine.get(farbe); if (!s) { s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, css(farbe, 1)); v.addColorStop(1, css(farbe, 0)); g.fillStyle = v; g.fillRect(0, 0, 128, 128); scheine.set(farbe, s); } c.setTransform(1, 0, 0, 1, ox, oy); c.globalAlpha = alpha; if (leicht) c.globalCompositeOperation = 'lighter'; c.drawImage(s, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
      tagEnde() { if (!ton) return; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${ton.map((x) => x * 255)})`; c.fillRect(0, 0, b, h); c.globalCompositeOperation = 'source-over'; },
      ende() { c.setTransform(1, 0, 0, 1, 0, 0); }, raeume() {}, texturen: () => ({ zahl: 0, mb: 0 }) };
    return M;
  }
  return Object.assign(A, { gl, flach, quelle, vorbereiten });
})();
