// Alles in einer Datei: Liegt beim Wechsel auf eine neue Fassung noch eine alte index.html im Zwischenspeicher, passt trotzdem alles zusammen.
// Zwei Maler mit denselben Befehlen: „gl“ zeichnet mit der Grafikkarte in wenigen Schüben, „flach“ mit Canvas 2D (Rückfall und 4K-Foto).
// Befehle: beginn, bild, oval, schein, tagEnde (ab hier ohne Nachtfärbung), ende. Alle Maße sind Zielpixel.
window.Maler = (() => {
  const A = { halb: false }; // halb: Bilder in halber Größe auf die Grafikkarte (kleine Vorschau)
  const farben = new Map(), rgb = (f) => { let c = farben.get(f); if (!c) farben.set(f, (c = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16) / 255))); return c; };
  /** Eine Bildquelle: geladenes Bild oder selbst gemaltes Canvas. tex gehört dem GL-Maler, stufen dem flachen. */
  // Für die Grafikkarte wird das Bild außerhalb des Hauptfadens entschlüsselt. Direkt aus dem <img> stockt es in Chrome jedes Mal rund 10 ms.
  // WebKit (iPhone) ist umgekehrt: Dort kopiert createImageBitmap im Hauptfaden, ein mit decode() vorbereitetes <img> ist dreimal so schnell oben (gemessen mit garten-probe.mjs).
  const WEBKIT = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent);
  const vorbereiten = (q) => { if (q.bm || q.wartet) return null; q.wartet = true; const los = (b) => { q.bm = b; q.wartet = false; }; if (!(q.q instanceof HTMLImageElement) || !window.createImageBitmap) { los(q.q); return Promise.resolve(); } const halb = A.halb && !q.ganz && q.w > 200, mass = halb ? [{ resizeWidth: Math.round(q.w / 2), resizeHeight: Math.round(q.h / 2), resizeQuality: 'high' }] : [];
    if (WEBKIT) return q.q.decode().catch(() => {}).then(() => (halb ? createImageBitmap(q.q, ...mass) : q.q)).then(los, () => los(q.q));
    return createImageBitmap(q.q.datei || q.q, ...mass).then(los, () => los(q.q)); };
  /** Lädt ein Bild. Chrome entschlüsselt nur aus der Datei selbst wirklich nebenher, deshalb behält das <img> sie. */
  const hole = (src, eilig, da, fehlt) => { const i = new Image(); i.onload = () => { if (i.datei) URL.revokeObjectURL(i.src); da(i); }; i.onerror = fehlt; i.fetchPriority = eilig ? 'high' : 'low'; if (WEBKIT || !window.createImageBitmap) { i.src = src; return; } fetch(src, { priority: i.fetchPriority }).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { i.datei = b; i.src = URL.createObjectURL(b); }).catch(fehlt); };
  const quelle = (q) => ({ q, w: q.naturalWidth || q.width, h: q.naturalHeight || q.height, tex: null, bm: null, wartet: false, stufen: null, seit: 0, zuletzt: 0 });

  // ---------- Grafikkarte ----------
  const PLAETZE = 16, MAX = 2048, FELD = 7; // Texturen je Schub, Rechtecke je Schub, Werte je Ecke
  const wahl = (a, b) => (b - a === 1 ? `return texture(T[${a}],p,-.5);` : `if(s<${(a + b) / 2}.){${wahl(a, (a + b) / 2)}}else{${wahl((a + b) / 2, b)}}`);
  const ECKE = `#version 300 es
layout(location=0) in vec2 o; layout(location=1) in vec2 p; layout(location=2) in vec4 f; layout(location=3) in vec2 a; uniform vec2 g; out vec2 vp; out vec4 vf; flat out vec2 va;
void main(){ gl_Position=vec4(o.x*g.x-1.,1.-o.y*g.y,0.,1.); vp=p; vf=f; va=a; }`;
  // Bei Texturen sagt a.y, wie weit gleich das nächste Bild darüberblendet: Deckendes bleibt deckend, der Schatten wird nicht doppelt so dunkel.
  // a.x: 0 bis 15 = Textur, -1 = Oval (a.y > 0: nur der Rand, so breit), -2 = weicher Schein
  const PUNKT = `#version 300 es
precision highp float; uniform sampler2D T[${PLAETZE}]; uniform vec3 ton; in vec2 vp; in vec4 vf; flat in vec2 va; out vec4 aus;
vec4 hole(float s, vec2 p){ ${wahl(0, PLAETZE)} }
void main(){ vec4 c; if(va.x>-.5) { c=hole(va.x,vp); if(va.y>0.) c*=(1.-va.y)/max(1.-c.a*va.y,1e-3); c*=vf; } else { float d=length(vp); if(va.x<-1.5) c=vf*max(0.,1.-d); else { float n=max(length(vec2(dFdx(d),dFdy(d))),1e-6), r=(d-1.)/n; c=vf*clamp(va.y>0.?va.y*.5-abs(r)+.5:.5-r,0.,1.); } } aus=vec4(c.rgb*ton,c.a); }`;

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
    cv.addEventListener('webglcontextrestored', () => { runde++; alle.forEach((q) => { q.tex = null; }); alle.clear(); if (einrichten()) { M.verloren = false; M.beiRueckkehr?.(); } });
    const schub = () => { if (n) { G.bufferSubData(G.ARRAY_BUFFER, 0, F, 0, n * 4 * FELD); G.drawElements(G.TRIANGLES, n * 6, G.UNSIGNED_SHORT, 0); M.schuebe++; } n = 0; belegt = 0; };
    function hochladen(q) {
      const a = performance.now(); schub(); G.activeTexture(G.TEXTURE0); q.tex = G.createTexture(); G.bindTexture(G.TEXTURE_2D, q.tex); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, G.RGBA, G.UNSIGNED_BYTE, q.bm); q.bm.close?.(); q.bm = null; if (!q.nurGross) G.generateMipmap(G.TEXTURE_2D);
      G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, q.nurGross ? G.LINEAR : G.LINEAR_MIPMAP_LINEAR); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE);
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
      bild(q, sx, sy, sw, sh, x, y, x0, y0, x1, y1, a = 1, bb = 0, c = 0, d = 1, alpha = 1, sofort = false, blende = 0) {
        if (n === MAX) schub(); // vor der Platzsuche, sonst zeigt das nächste Bild auf eine fremde Textur
        if (!q.tex) { if (!q.bm) { const w = vorbereiten(q); if (q.bm === null) { w?.then(() => M.beiBild?.()); M.rest++; return 0; } } if (budget <= 0) { M.rest++; return 0; } hochladen(q); if (sofort) q.seit = -1e9; }
        q.zuletzt = nr; q.wann = jetzt; const k = Math.min(1, (jetzt - q.seit + 16) / 240); if (k < 1) M.rest++;
        let s = 0; while (s < belegt && texte[s] !== q) s++; if (s === belegt) { if (s === PLAETZE) { schub(); s = 0; } texte[s] = q; belegt = s + 1; G.activeTexture(G.TEXTURE0 + s); G.bindTexture(G.TEXTURE_2D, q.tex); }
        const al = alpha * k; viereck(x, y, x0, y0, x1, y1, a, bb, c, d, sx / q.w, sy / q.h, (sx + sw) / q.w, (sy + sh) / q.h, byte(al, al, al, al), s, blende); return k;
      },
      /** Ellipse. rand > 0: nur der Rand. halb: nur die obere Hälfte. leicht: hellt auf, statt zu decken. */
      oval(x, y, rx, ry, farbe, alpha, rand = 0, dreh = 0, halb = false) { const [r, g, bl] = rgb(farbe), e = rand / 2 + 1.5, u1 = 1 + e / Math.max(rx, .01), v1 = 1 + e / Math.max(ry, .01), co = Math.cos(dreh), si = Math.sin(dreh); viereck(x, y, -rx * u1, -ry * v1, rx * u1, halb ? 0 : ry * v1, co, si, -si, co, -u1, -v1, u1, halb ? 0 : v1, byte(r * alpha, g * alpha, bl * alpha, alpha), -1, rand); },
      schein(x, y, rx, ry, farbe, alpha, leicht) { const [r, g, bl] = rgb(farbe); viereck(x, y, -rx, -ry, rx, ry, 1, 0, 0, 1, -1, -1, 1, 1, byte(r * alpha, g * alpha, bl * alpha, leicht ? 0 : alpha), -2, 0); },
      tagEnde() { schub(); G.uniform3f(uton, 1, 1, 1); },
      ende() { schub(); },
      /** Gibt frei, was lange nicht gebraucht wurde: Texturen und fertig entschlüsselte Bilder, die nie zu sehen waren. */
      raeume(liste, behalten) { const da = liste.filter((q) => (q.tex || q.bm?.close) && q.zuletzt !== nr).sort((p, q) => q.zuletzt - p.zuletzt); for (const q of da.slice(behalten)) { if (q.tex) { G.deleteTexture(q.tex); q.tex = null; alle.delete(q); } if (q.bm) { q.bm.close(); q.bm = null; } } },
      /** Gibt Bilder frei, die seit einer Weile außer Sicht sind. Die Datei bleibt, vor dem nächsten Auftritt wird sie wieder entschlüsselt. */
      ruhen(liste, ms) { for (const q of liste) { if (!q.tex && !q.bm?.close) continue; q.wann ??= jetzt; if (jetzt - q.wann < ms) continue; if (q.tex) { G.deleteTexture(q.tex); q.tex = null; alle.delete(q); } if (q.bm) { q.bm.close(); q.bm = null; } q.wann = null; } },
      texturen: () => ({ zahl: alle.size, mb: [...alle].reduce((s, q) => s + q.w * q.h * 4 * (q.nurGross ? 1 : 4 / 3), 0) / 1048576 }), verliere: () => G.getExtension('WEBGL_lose_context'),
    });
  }

  // ---------- Canvas 2D ----------
  // Beendet das System den Grafikprozess (wenig Speicher, App im Hintergrund), sind selbst gemalte Canvas danach leer, geladene Bilder nicht.
  // Ein Wächter-Canvas zeigt das an. Dann gilt eine neue Runde, und alles Zwischengespeicherte wird neu gemalt.
  let runde = 0, wache = null, geprueft = -1e9; const lese = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const heil = (w) => { lese.clearRect(0, 0, 1, 1); lese.drawImage(w, 0, 0, 1, 1); return lese.getImageData(0, 0, 1, 1).data[3] > 0; };
  const wachen = (t) => { if (t - geprueft < 1000) return; geprueft = t; if (wache && heil(wache)) return; const w = document.createElement('canvas'), x = w.getContext('2d'); w.width = w.height = 300; if (!x) return; x.fillRect(0, 0, 300, 300); if (!heil(w)) return; if (wache) runde++; wache = w; };
  function halbiere(q) { const r = [q.q]; let v = q.q, b = q.w, h = q.h; for (let k = 0; k < 3 && b > 60; k++) { const c = document.createElement('canvas'); c.width = b = Math.ceil(b / 2); c.height = h = Math.ceil(h / 2); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(v, 0, 0, b, h); r.push(c); v = c; } return r; }
  function flach(c, fein) {
    let b = 0, h = 0, ox = 0, oy = 0, ton = null, jetzt = 0; const css = (f, a) => { const [r, g, bl] = rgb(f); return `rgba(${r * 255},${g * 255},${bl * 255},${a})`; }, scheine = new Map(); let meine = runde;
    const M = { art: 'flach', verloren: false, schuebe: 0, rest: 0,
      beginn(B, H, dx, dy, t, zeit) { if (fein) geprueft = -1e9; wachen(zeit); if (meine !== runde) { meine = runde; scheine.clear(); } b = B; h = H; ox = dx; oy = dy; ton = t; jetzt = zeit; M.rest = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = fein ? 'high' : 'low'; c.fillStyle = '#5fa443'; c.fillRect(0, 0, b, h); },
      bild(q, sx, sy, sw, sh, x, y, x0, y0, x1, y1, a = 1, bb = 0, cc = 0, d = 1, alpha = 1, sofort = false) {
        if (!q.stufen || q.runde !== runde) { q.runde = runde; q.stufen = q.ganz ? [q.q] : halbiere(q); if (!q.seit) q.seit = sofort ? -1e9 : jetzt; } const k = fein ? 1 : Math.min(1, (jetzt - q.seit + 16) / 240); if (k < 1) M.rest++;
        const s = (x1 - x0) / sw; let i = 0; while (i < q.stufen.length - 1 && s * (1 << i) < .5) i++; const st = q.stufen[i], f = (st.naturalWidth || st.width) / q.w; c.setTransform(a, bb, cc, d, x + ox, y + oy); c.globalAlpha = alpha * k; c.drawImage(st, sx * f, sy * f, sw * f, sh * f, x0, y0, x1 - x0, y1 - y0); c.globalAlpha = 1; return k;
      },
      oval(x, y, rx, ry, farbe, alpha, rand = 0, dreh = 0, halb = false) { c.setTransform(1, 0, 0, 1, ox, oy); c.beginPath(); c.ellipse(x, y, rx, ry, dreh, halb ? Math.PI : 0, Math.PI * 2); if (rand) { c.lineWidth = rand; c.strokeStyle = css(farbe, alpha); c.stroke(); } else { c.fillStyle = css(farbe, alpha); c.fill(); } },
      schein(x, y, rx, ry, farbe, alpha, leicht) { let s = scheine.get(farbe); if (!s) { s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, css(farbe, 1)); v.addColorStop(1, css(farbe, 0)); g.fillStyle = v; g.fillRect(0, 0, 128, 128); scheine.set(farbe, s); } c.setTransform(1, 0, 0, 1, ox, oy); c.globalAlpha = alpha; if (leicht) c.globalCompositeOperation = 'lighter'; c.drawImage(s, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
      tagEnde() { if (!ton) return; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${ton.map((x) => x * 255)})`; c.fillRect(0, 0, b, h); c.globalCompositeOperation = 'source-over'; },
      ende() { c.setTransform(1, 0, 0, 1, 0, 0); }, raeume() {}, ruhen() {}, texturen: () => ({ zahl: 0, mb: 0 }) };
    return M;
  }
  return Object.assign(A, { gl, flach, quelle, vorbereiten, hole, runde: () => runde });
})();

// Lerngarten: Karte aus Kacheln, gerenderte Blumen und Tiere, alles auf einem Canvas. Gezeichnet wird über den Maler (oben).
// Eingang: setzeStand({minuten, daten, serie, funde, federn, nativ, oben, links, rechts, name, laeuft}), setzeAktiv(ja); Ausgang: Nachrichten {typ, ...} an die App.
(() => {
  const D = window.DATEN, P = D.plan, SIN = Math.sin(P.pitch * Math.PI / 180), COS = Math.cos(P.pitch * Math.PI / 180), W = P.breite, H = P.oben + P.tiefe * SIN, STUFE = 20;
  const $ = (i) => document.getElementById(i), PI2 = Math.PI * 2, zuf = (a, b) => a + Math.random() * (b - a), klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  let S = { minuten: 0, daten: [], serie: 0, funde: [], federn: [], mini: false, nativ: false }, vorschau = false, B = 0, HH = 0, dpr = 1, nachtHand = null, ton = false;
  const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches, MINI = location.hash.includes('mini') || !!window.GARTEN_MINI, pfad = (n) => window.BILDER?.[n] ?? 'bild/' + n + '.webp'; /* BILDER: Fassung für unterwegs, alles in einer Datei */ if (MINI) document.documentElement.classList.add('mini');
  // Hat sich die Grafikkarte heute als langsam erwiesen, gleich mit Canvas 2D beginnen. Morgen bekommt sie eine neue Chance.
  function merk(w) { try { if (w) localStorage.setItem('garten-2d', w); return localStorage.getItem('garten-2d'); } catch { return null; } }
  const aufFlach = () => { if (location.hash.includes('2d')) return; location.hash += '2d'; location.reload(); };
  Maler.halb = MINI; let cv = $('c'), maler = location.hash.includes('2d') || (!location.hash.includes('gl') && merk() === new Date().toDateString()) ? null : Maler.gl(cv, location.hash.includes('gl')); // ohne brauchbare Grafikkarte zeichnet Canvas 2D
  if (!maler) { const n = cv.cloneNode(); cv.replaceWith(n); cv = n; maler = Maler.flach(cv.getContext('2d', { alpha: false })); }
  const melde = (o) => { const t = JSON.stringify({ quelle: 'garten', ...o }); if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(t); else if (parent !== window) parent.postMessage(t, location.origin); };
  const u = (x) => x + W / 2, v = (y, z = 0) => P.oben + (P.tiefe / 2 - y) * SIN - z * COS, yVon = (vv) => P.tiefe / 2 - (vv - P.oben) / SIN;
  // ---------- Bilder ----------
  // Fehlt ein Bild, wird es nach 2, 5, 15 und dann alle 60 Sekunden noch einmal geholt, und sofort, wenn das Netz zurück ist.
  const offen = new Set(), spaeter = (f, s) => { const los = () => { clearTimeout(t); if (offen.delete(los)) f(); }, t = setTimeout(los, s * 1000); offen.add(los); }; addEventListener('online', () => [...offen].forEach((f) => f()));
  // Auf scharfen Bildschirmen wird der Boden selbst im Überblick kaum verkleinert. Dann entfallen die kleineren Bildstufen, ein Viertel des Speichers.
  const nurGross = (ppu) => minZ() * dpr > ppu * .58;
  // Entschlüsselt wird vor dem Zeichnen, sonst stockt das erste Bild, in dem etwas Neues auftaucht.
  const fertig = async (i, ganz, spaet) => { const q = Maler.quelle(i); q.ganz = ganz; if (ganz) q.nurGross = nurGross(i === kartenbild ? i.naturalWidth * KP / KW : KP); if (!spaet) await (maler.art === 'gl' ? Maler.vorbereiten(q) : i.decode().catch(() => {})); return q; };
  let neu = true, gezeigt = false, kartenbild = null; const bilder = {}, lade = (n, fehlt, spaet) => (bilder[n] ??= new Promise((ok) => { let k = 0; wartend++; const los = () => Maler.hole(pfad(n), true, (i) => { wartend--; if (n === 'karte') kartenbild = i; fertig(i, n === 'karte', spaet).then((q) => { bilder[n].da = q; neu = true; ok(i); }); }, () => { fehlt?.(); spaeter(los, [2, 5, 15, 60][Math.min(k++, 3)]); }); los(); }));
  // Kacheln: Die geladene Datei bleibt (klein), auf der Grafikkarte liegen nur die sichtbaren und die zuletzt gesehenen.
  const kacheln = new Map(), KW = D.karte[0], KH = D.karte[1], KP = D.karte[2], KG = D.karte[3]; let ladend = 0, wartend = 0;
  function kachel(i, j) { const k = i + '_' + j, alt = kacheln.get(k); if (alt) return alt.da; if (!gezeigt && (wartend || !bereit)) return null; /* beim Öffnen zuerst die Blumen */ const t = { da: null }; kacheln.set(k, t); ladend++; Maler.hole(pfad('k' + k), false, (b) => fertig(b, true).then((q) => { ladend--; t.da = q; neu = true; }), () => { ladend--; spaeter(() => { kacheln.delete(k); neu = true; }, 5); }); return null; }
  // ---------- Kamera ----------
  const cam = { u: u(0), v: v(-1), z: 60 }; let ziel = null;
  const minZ = () => Math.max(B / W, HH / H), maxZ = () => 230;
  function grenzen(c = cam, b = B, h = HH) { c.z = klemm(c.z, Math.max(b / W, h / H), maxZ()); c.u = klemm(c.u, b / 2 / c.z, W - b / 2 / c.z); c.v = klemm(c.v, h / 2 / c.z, H - (h / 2 - (MINI ? 0 : 120)) / c.z); }
  let stufe = MINI ? 2 : 3; const grund = () => Math.min(3, window.devicePixelRatio || 1);
  function groesse() { dpr = Math.min(stufe, grund()); B = innerWidth; HH = innerHeight; cv.width = Math.round(B * dpr); cv.height = Math.round(HH * dpr); const boden = [...kacheln.values()].map((t) => t.da).filter(Boolean), anders = boden.filter((q) => q.nurGross !== nurGross(KP)); anders.forEach((q) => { q.nurGross = !q.nurGross; }); if (anders.length) maler.ruhen(anders, -1); /* gedreht oder unschärfer gestellt: neu hochladen */ grenzen(); neu = true; }
  const flug = (x, y, z, dauer = 1100) => { const n = { u: u(x), v: v(y) , z: z || cam.z }; grenzen(n); ziel = { a: { ...cam }, b: n, t0: null, d: RUHIG ? 1 : dauer }; };
  // ---------- Bestand ----------
  const ARTNAME = { rose: 'Rote Rose', orchidee: 'Orchidee', sonnenblume: 'Sonnenblume', tulpen: 'Tulpen', gaensebluemchen: 'Gänseblümchen', lavendel: 'Lavendel' }, artname = (n) => ARTNAME[n.replace(/\d$/, '')];
  const minuten = () => vorschau ? 99999 : S.minuten, anzahl = () => Math.min(P.plaetze.length, Math.floor(minuten() / STUFE));
  let dinge = [], reihe = [], neuVon = 1e9, neuSeit = 0, neuAb = .35;
  function baue() {
    const m = minuten(), n = anzahl(); dinge = [];
    for (const [name, x, y, ab] of P.bau) if (m >= ab) dinge.push({ art: 'bau', name, x, y, gr: 1 });
    P.plaetze.forEach(([name, x, y, sp], i) => { if (i < n) dinge.push({ art: 'blume', name, x, y, sp: false, i, gr: .94 + ((i * 37) % 11) / 70, ph: i * 1.7 }); });
    if (n < P.plaetze.length) { const [name, x, y] = P.plaetze[n], q = (m % STUFE) / STUFE; dinge.push({ art: 'keim', name: q < .35 ? 'keimling' : name, x, y, i: n, gr: q < .35 ? .75 + q : .3 + q * .55, ph: 1 }); }
    for (const d of dinge) { lade(d.name); d.baum = /baum/.test(d.name); d.laterne = d.name === 'laterne'; } reihe = [...dinge].sort((p, q) => q.y - p.y); tiere(m); neu = true; // hinten zuerst
  }
  // ---------- Tiere ----------
  const KN = { w: [-3.2, 0], n: [0, 3.2], e: [3.2, 0], s: [0, -3.2], rw: [-9.8, 0], re: [9.8, 0], rn: [0, 9.8], rs: [0, -9.8], r1: [6.9, 6.9], r2: [-6.9, 6.9], r3: [-6.9, -6.9], r4: [6.9, -6.9], a1: [9.05, 3.75], a2: [3.75, 9.05], a3: [-3.75, 9.05], a4: [-9.05, 3.75], a5: [-9.05, -3.75], a6: [-3.75, -9.05], a7: [3.75, -9.05], a8: [9.05, -3.75], ro: [-14.5, 0], ro2: [-14.5, 10.8], kr: [0, 13.2], ro3: [-12.4, 13.2], te: [13.9, 0], te2: [13.9, 8.6], te3: [9.3, 13.2], sl: [-7.9, -19.5], sr: [7.9, -19.5], su: [0, -19.5], no: [0, 16.6], ww: [-20, 0], ee: [20, 0] };
  const KA = 'w-n n-e e-s s-w w-rw e-re n-rn s-rs re-a1 a1-r1 r1-a2 a2-rn rn-a3 a3-r2 r2-a4 a4-rw rw-a5 a5-r3 r3-a6 a6-rs rs-a7 a7-r4 r4-a8 a8-re rw-ro ro-ro2 ro-ww rn-kr kr-ro3 kr-te3 kr-no re-te te-te2 te-ee r3-sl r4-sr rs-su'.split(' ').map((e) => e.split('-')), NB = {};
  for (const [a, b] of KA) { (NB[a] ??= []).push(b); (NB[b] ??= []).push(a); }
  const KATZEN = [['rot', 'Florence', 300], ['grau', 'Nebel', 900], ['schwarz', 'Amy', 2400], ['garfield', 'Garfield', 1500]]; let katzen = [], tauben = [], falter = [];
  // Wesen: Tempo, Weg je Schrittfolge, wie oft Sitzen und Schlafen, Sprüche. Garfield hat unten sein eigenes Leben.
  const SONST = { tempo: .72, schritt: .8, sitz: .22, schlaf: .05, sagt: ['schnurrt.', 'mag das.', 'will mehr davon.', 'blinzelt müde.'] }, WESEN = { garfield: { tempo: .40, schritt: .54, sitz: .5, schlaf: 0, rund: true } }, wesen = (k) => WESEN[k.f] || SONST;
  function tiere(m) {
    KATZEN.forEach(([f, name, ab], i) => { const da = katzen.find((k) => k.f === f); const eigene = f === 'garfield'; if (m >= ab && !da && D.tiere[eigene ? 'garfield_sitz' : 'katze_' + f]) { /* alte daten.js im Zwischenspeicher: kommt beim nächsten Laden */ const o = ['w', 'e', 'rs', 's'][i], [x, y] = KN[o]; katzen.push({ f, name, x, y, ort: o, von: null, ziel: null, zustand: 'sitz', bis: zeit + 2 + i * 3, weg: 0, seite: 1, takt: Math.random() * 9, streich: 0 }); if (eigene) ['sitz', 'geh', 'lieg', 'tun'].forEach((t) => lade('garfield_' + t, null, t !== 'sitz')); else lade('katze_' + f); } if (m < ab && da) { katzen = katzen.filter((k) => k !== da); if (happen?.k === da) happen = null; } });
    const n = m >= 1800 ? 11 : m >= 900 ? 8 : m >= 300 ? 6 : m >= 120 ? 4 : m >= 60 ? 2 : 0; while (tauben.length > n) tauben.pop();
    while (tauben.length < n) { const i = tauben.length, f = i % 4 === 3 ? 'grau' : 'weiss', a = i * 2.4; tauben.push({ f, x: 2.6 * Math.cos(a), y: 2.4 * Math.sin(a) - .4, z: 0, zustand: 'steh', bis: zeit + zuf(1, 9), seite: i % 2 ? 1 : -1, takt: Math.random() * 9 }); lade('taube_' + f); }
    if (!falter.length) falter = [0, 1, 2, 1, 0].map((k, i) => { lade('falter' + k); return { k, x: zuf(-6, 6), y: zuf(-6, 6), z: .8, a: zuf(0, 6), ph: i * 2 }; });
  }
  const LANDE = [[-1, -2.9], [1.4, -2.7], [-2.6, -1.2], [2.4, .9], [-2.2, 1.9], [.4, 2.9], [8.3, 2.3, 'haus'], [7.6, 1.2], [-9.8, 1], [0, -8], [-14.5, 4], [13.9, 4], [0, 12], [-1, -14], [8, -12], [-8, -15], [0, 16]];
  function start(t, wohin) { const l = wohin || LANDE[Math.floor(Math.random() * LANDE.length)], zx = l[0] + zuf(-.8, .8), zy = l[1] + zuf(-.7, .7), d = Math.hypot(zx - t.x, zy - t.y); if (!wohin && l[2]) { t.b = { x: 8.3, y: 1.7, z: 0 }; } else t.b = { x: zx, y: zy, z: 0 }; if (RUHIG) { t.x = zx; t.y = zy; t.z = 0; neu = true; return; } t.a = { x: t.x, y: t.y, z: t.z }; t.bogen = zuf(-5, 5); t.hoch = zuf(3, 6) + d * .12; t.dauer = Math.max(2.4, d / 3.6 + 1.6); t.t = 0; t.zustand = 'flug'; }
  function bewege(dt) { // Bewegung reduziert: Tiere bleiben, wo sie sind, statt mitten im Schritt einzufrieren
    if (!RUHIG) {
    for (const k of katzen) {
      k.takt += dt;
      if (k.f === 'garfield' && garfieldLebt(k, dt)) continue;
      if (k.zustand === 'geh') { const [zx, zy] = KN[k.ziel], dx = zx + k.vx - k.x, dy = zy + k.vy - k.y, d = Math.hypot(dx, dy), soll = k.danach ? Math.min(wesen(k).tempo, .12 + d * 1.3) : wesen(k).tempo; k.tempo += klemm(soll - k.tempo, -2 * dt, 1.1 * dt); const s = dt * k.tempo; if (d < .05) { k.von = k.ort; k.ort = k.ziel; k.ziel = null; if (k.danach) { if (k.f === 'garfield') { wechsle(k, 'sitz'); k.plumps = zeit + .45; } else k.zustand = k.danach; k.bis = zeit + (k.danach === 'sitz' ? zuf(5, 13) : zuf(14, 30)); } else weiter(k); } else { k.x += dx / d * Math.min(s, d); k.y += dy / d * Math.min(s, d); k.weg += s; if (Math.abs(dx) > .25) k.seite = dx > 0 ? 1 : -1; } }
      else if (zeit > k.bis) weiter(k);
    }
    for (const t of tauben) {
      t.takt += dt;
      if (t.zustand === 'flug') { t.t += dt / t.dauer; const q = Math.min(1, t.t), e = q * q * (3 - 2 * q), dx = t.b.x - t.a.x, dy = t.b.y - t.a.y, l = Math.hypot(dx, dy) || 1, s = Math.sin(Math.PI * e) * t.bogen, ox = t.x; t.x = t.a.x + dx * e - dy / l * s; t.y = t.a.y + dy * e + dx / l * s; t.z = t.a.z + (t.b.z - t.a.z) * e + t.hoch * Math.pow(Math.sin(Math.PI * Math.pow(q, .85)), .8); if (Math.abs(t.x - ox) > .002) t.seite = t.x > ox ? 1 : -1; if (q >= 1) { t.zustand = 'steh'; t.z = t.b.z; t.bis = zeit + zuf(5, 16); } }
      else if (zeit > t.bis) start(t, futter && zeit < futter.bis ? [futter.x, futter.y] : null);
      else for (const k of katzen) if (Math.hypot(k.x - t.x, k.y - t.y) < 1.1) start(t);
    }
    for (const f of falter) { f.a += zuf(-3, 3) * Math.sqrt(dt / 30); const z = Math.hypot(f.x, f.y) > 9 ? Math.atan2(-f.y, -f.x) : f.a; f.a = z; f.x += Math.cos(z) * dt * .8; f.y += Math.sin(z) * dt * .8; f.z = .9 + .4 * Math.sin(zeit * 1.3 + f.ph); }
    }
    for (const t of teilchen) { t.x += t.vx * dt; t.y += t.vy * dt; t.vy += (t.g || 0) * dt; t.l -= dt; } if (teilchen.length) teilchen = teilchen.filter((t) => t.l > 0);
  }
  function weiter(k) { if (k.ziel && k.zustand !== 'geh') { k.tempo = .1; k.zustand = 'geh'; return; } const m = NB[k.ort].filter((o) => o !== k.von || NB[k.ort].length < 2); k.ziel = m[Math.floor(Math.random() * m.length)]; k.vx = zuf(-.25, .25); k.vy = zuf(-.2, .2); if (k.zustand !== 'geh') k.tempo = .1; k.zustand = 'geh'; const r = Math.random(); const w = wesen(k); k.danach = r < w.sitz ? 'sitz' : r < w.sitz + w.schlaf ? 'schlaf' : null; } // steht früh fest, damit sie vor dem Hinsetzen langsamer wird
  // ---------- Garfield ----------
  // Luisas Kater. Seine Haltungen bilden einen kleinen Baum: gehen, sitzen, liegen, von dort eingerollt oder auf dem Rücken. Jeder Wechsel läuft über echte Zwischenbilder.
  const AHN = { sitz: 'geh', lieg: 'sitz', schlaf: 'lieg', ruecken: 'lieg' }, HALT = { sitz: ['sitz', 0, .3], lieg: ['lieg', 2, .35] };
  const UEBER = { sitz: [['sitz', 7, .15], ['sitz', 8, .15], ['sitz', 9, .16]], lieg: [['lieg', 0, .22], ['lieg', 1, .24]], schlaf: [['lieg', 3, .5], ['lieg', 4, .3], ['lieg', 5, .3]], ruecken: [['lieg', 8, .17], ['lieg', 9, .17], ['lieg', 10, .2]] };
  const TATEN = {
    hunger: [['tun', 0, .9], ['tun', 1, .5], ['tun', 2, .2], ['tun', 3, .3], ['tun', 2, .18], ['tun', 3, .3], ['tun', 2, .2], ['tun', 0, 1.1]],
    schnuppern: [['tun', 0, .3], ['tun', 1, .16], ['tun', 0, .16], ['tun', 1, .16], ['tun', 0, .5], ['tun', 1, .16], ['tun', 0, .3]],
    lecken: [['tun', 0, .25], ['tun', 2, .2], ['tun', 3, .32], ['tun', 2, .2], ['tun', 3, .32], ['tun', 2, .2]],
    gaehnen: [['sitz', 6, .3], ['tun', 4, .32], ['tun', 5, 1.1], ['tun', 6, .35], ['sitz', 6, .45]],
    strecken: [...[...UEBER.sitz].reverse(), ['tun', 10, .35], ['tun', 11, 1], ['tun', 12, .7], ['tun', 11, .35], ['tun', 10, .3], ...UEBER.sitz],
    blinzeln: [['sitz', 6, .2], ['sitz', 0, .35], ['sitz', 6, .9]],
  };
  const essen = ['fisch', 'keule', 'milch', 'keks', 'kaese'], bogenDa = (n) => { const q = bilder[n]?.da; if (!q) return false; if (maler.art !== 'gl' || q.tex || q.bm) return true; Maler.vorbereiten(q); return false; };
  function weg(a, b) { const hoch = [], ab = []; for (let x = a; x; x = AHN[x]) hoch.push(x); for (let x = b; x; x = AHN[x]) ab.unshift(x); const g = hoch.find((x) => ab.includes(x)), r = []; for (const x of hoch) { if (x === g) break; r.push(...[...UEBER[x]].reverse()); if (AHN[x] !== g && HALT[AHN[x]]) r.push(HALT[AHN[x]]); } const rest = ab.slice(ab.indexOf(g) + 1); rest.forEach((x, i) => { r.push(...UEBER[x]); if (i < rest.length - 1) r.push(HALT[x]); }); return r; }
  /** Neue Haltung. Läuft noch etwas, wird angehängt: Garfield springt nie. */
  function wechsle(k, z) { if (k.zustand === z) return; if (!RUHIG) k.folge = [...(k.folge || []), ...weg(k.zustand, z)]; k.zustand = z; k.tunAb = zeit + zuf(3, 7); neu = true; }
  function tue(k, was, nun) { if (k.zustand !== 'sitz') wechsle(k, 'sitz'); k.zuletztTat = was; k.tunAb = zeit + zuf(7, 15); if (was === 'hunger') { k.denkt = zeit + (nun ? 0 : .5); k.essen = essen[Math.floor(Math.random() * essen.length)]; k.knurr = zeit + .8; neu = true; [70, 58, 74, 52].forEach((f, i) => klang(f, .8 + i * .17, .22, .09, 'triangle', f * .72)); } if (!RUHIG) k.folge = [...(k.folge || []), ...TATEN[was]]; }
  function garfieldLebt(k, dt) { // true: Er ist beschäftigt oder ruht, gelaufen wird gerade nicht
    if (k.folge) { if (k.folge.slice(0, 2).some(([t]) => !bogenDa('garfield_' + t))) return true; k.ft = (k.ft || 0) + dt; while (k.folge.length && k.ft >= k.folge[0][2]) { k.ft -= k.folge.shift()[2]; k.folge[0]?.[3]?.(); } if (!k.folge.length) { k.folge = null; k.ft = 0; k.takt = 0; } return true; }
    if (happen?.k === k && !RUHIG) happen = null; // sein Ablauf ist vorbei, dann liegt auch nichts mehr da
    if (k.zustand === 'geh') return !bogenDa('garfield_geh');
    if (k.freude && zeit > k.freude) { k.freude = 0; tue(k, 'hunger', true); if (sicht(k.x, k.y)) blase(k.x, k.y, 2.6, zieh('fertig'), k.name, 4200); return true; }
    if (zeit < k.bis) { if (k.zustand === 'sitz' && zeit > (k.tunAb ?? 0)) { const l = ['hunger', 'schnuppern', 'lecken', 'gaehnen', 'strecken', 'blinzeln', 'blinzeln'].filter((x) => x !== k.zuletztTat && !(x === 'hunger' && zeit < (k.satt ?? 0)) && !(x === 'hunger' && zeit - (k.denkt ?? -99) < 45)); tue(k, l[Math.floor(Math.random() * l.length)]); } return true; }
    const r = Math.random(), z = k.zustand; // Zeit für eine neue Haltung
    if (z === 'sitz') { if (r < .5) losgehen(k); else { wechsle(k, 'lieg'); k.bis = zeit + zuf(7, 14); } }
    else if (z === 'lieg') { if (r < .45) { wechsle(k, 'schlaf'); k.bis = zeit + zuf(24, 50); } else if (r < .75) { wechsle(k, 'ruecken'); k.bis = zeit + zuf(12, 22); } else { wechsle(k, 'sitz'); k.bis = zeit + zuf(6, 12); } }
    else if (z === 'schlaf') { tue(k, 'gaehnen'); tue(k, zeit < (k.satt ?? 0) ? 'strecken' : 'hunger'); k.bis = zeit + zuf(14, 22); } // aufgewacht: gähnen, dann gleich wieder ans Essen denken
    else { wechsle(k, 'lieg'); k.bis = zeit + zuf(6, 12); }
    return true;
  }
  function losgehen(k) { const vor = k.zustand; weiter(k); if (vor !== 'geh') k.folge = [...(k.folge || []), ...weg(vor, 'geh')]; }
  // Sprüche: gemischt gezogen, keiner kommt zweimal hintereinander und keiner wieder, bevor alle dran waren. {n} ist der Name aus den Einstellungen.
  const SPRUECHE = {
    hunger: ['{n}, ich habe Hunger.', 'Ich hatte heute erst dreimal Frühstück.', 'Zeit für einen kleinen Snack?', 'Mein Napf sieht irgendwie traurig aus.', 'Ich würde dir ja helfen, aber ich habe Hunger.', 'Hast du zufällig etwas zu essen dabei?', 'Mein Bauch hat gerade etwas Wichtiges gesagt.', 'Ich glaube, es ist schon wieder Abendessen.', 'Riechst du das auch? Nein? Schade.', 'Ich zähle keine Schäfchen. Ich zähle Leckerlis.', 'Zwischen zwei Mahlzeiten passt immer noch eine.', 'Der Koi im Teich und ich sind nur Freunde. Leider.', 'Mein Bauch und ich haben abgestimmt: Es gibt Essen.', '{n}, hast du gerade „Futter“ gedacht? Ich habe es gehört.', 'Ein leerer Napf ist auch nur ein Napf ohne Zukunft.', 'Ich bin heute schon den ganzen Weg bis zum Brunnen gelaufen. Das macht hungrig.', 'Können Rosen eigentlich Beilage sein?'],
    lernen: ['Du lernst, ich esse. Gute Aufteilung.', 'Lernen macht hungrig. Zuschauen auch.', 'Du bist fleißig. Ich bin hungrig.', '{n}, du schaffst das. Ich glaube an dich.', 'Ich bin stolz auf dich. Und hungrig.', 'Du lernst wirklich toll. Gibt es dafür Leckerlis?', 'Jede Blume hier hast du dir verdient. Ich habe sie bewacht.', 'Ein Kapitel für dich, ein Häppchen für mich.', 'Frag mich ruhig ab. Bei Fischsorten bin ich stark.', '{n}, mach ruhig Pause. Ich zeige dir, wie das geht.', 'Kluge Köpfe brauchen Pausen. Runde Kater auch.', 'Wenn du fertig bist, erzähl mir alles. Beim Essen.'],
    faul: ['Ich bin nicht dick. Ich bin gemütlich.', 'Ich passe auf den Garten auf. Vom Boden aus.', 'Erst streicheln, dann füttern.', 'Ich habe extra für dich meine Augen aufgemacht.', 'Rund ist auch eine Form von Fitness.', 'Ich renne nicht. Ich komme mit Würde an.', 'Da hinten ist Unkraut. Ich habe es im Liegen gesehen.', 'Mehr Bauch heißt mehr Platz zum Streicheln.', 'Ein bisschen weiter links. Ja. Genau da.', '{n}, du hast die besten Streichelhände.', 'Heute mache ich Sport. Morgen vielleicht auch nicht.'],
    muede: ['Noch fünf Minuten schlafen. Dann essen.', 'Ich habe gerade von meinem Mittagessen geträumt.', 'Hm? Gibt es Essen?', 'Du hast mich beim Träumen gestört. Es gab Lachs.', 'Ich war gar nicht eingeschlafen. Ich habe nur lange geblinzelt.', '{n}? Ist es schon Frühstück?'],
    bauch: ['Vorsicht, Bauch. Na gut, mach weiter.', 'Der Bauch ist heute geöffnet.', 'Schnurrrrr.', 'Wenn ich so liege, fällt das Futter direkt rein.'],
    satt: ['Mampf. Das war gut.', 'Danke, {n}. Das war knapp.', 'Lecker. Was gibt es als Nachtisch?', 'Satt. Für ungefähr zwanzig Sekunden.', 'Das merke ich mir. Mein Bauch auch.'],
    fertig: ['Geschafft, {n}! Jetzt gibt es Snacks, oder?', 'Lernzeit vorbei? Dann ist Essenszeit.', 'Neue Blume, neuer Hunger. Gut gemacht, {n}.'],
  }, beutel = {}, letzter = {};
  function zieh(art) { let b = beutel[art]; if (!b?.length) { b = beutel[art] = [...SPRUECHE[art]].map((s) => [Math.random(), s]).sort((p, q) => p[0] - q[0]).map((x) => x[1]); if (b.at(-1) === letzter[art]) b.unshift(b.pop()); } return (letzter[art] = b.pop()).replaceAll('{n}', S.name || 'Isi'); }
  const herzen = (k, n = 5) => { for (let i = 0; i < n; i++) teilchen.push({ herz: true, x: u(k.x) + zuf(-.5, .5), y: v(k.y, 1.1) + zuf(-.2, .2), vx: zuf(-.18, .18), vy: zuf(-.75, -.4), g: 0, l: zuf(1, 1.7), r: zuf(.11, .17), f: '#ef6b8a' }); }, schnurre = () => { for (let i = 0; i < 16; i++) klang(48 + (i % 2) * 7, i * .1, .1, .11, 'sawtooth'); };
  function streichle(k, finger) { // finger: gestrichen statt angetippt
    k.streich = zeit - (k.zuletzt ?? -99) < 12 ? k.streich + 1 : 1; k.zuletzt = zeit; const wach = k.zustand; herzen(k, finger ? 3 : 6); schnurre(); k.bis = Math.max(k.bis, zeit + 9);
    if (k.streich >= 5) { if (wach !== 'schlaf') wechsle(k, 'schlaf'); k.bis = zeit + 30; k.streich = 0; blase(k.x, k.y, 1.5, k.name + ' schläft jetzt ein.', 'Pst.'); return fund('katze', 'Katzenschlaf'); }
    if (wach === 'schlaf') { tue(k, 'gaehnen'); k.bis = zeit + 14; return sage(k, 'muede'); }
    if (wach === 'ruecken') return sage(k, 'bauch', 1.6);
    if (finger && k.streich === 3) { wechsle(k, 'ruecken'); k.bis = zeit + 16; return sage(k, 'bauch', 1.6); } // lange gekrault: Er rollt sich auf den Rücken
    if (wach === 'geh') wechsle(k, 'sitz'); else if (!k.folge && wach === 'sitz') { const satt = zeit < (k.satt ?? 0); if (!satt && Math.random() < .4) { tue(k, 'hunger', true); return sage(k, 'hunger'); } if (!RUHIG) k.folge = [...TATEN.blinzeln]; }
    sage(k, zeit < (k.satt ?? 0) ? 'satt' : ['hunger', 'lernen', 'faul'][Math.floor(Math.random() * 3)]);
  }
  const sage = (k, art, hoch = 2.6) => blase(k.x, k.y, hoch, zieh(art), k.name, 5200, !happen && zeit >= (k.satt ?? 0) && ['Leckerli geben', () => fuettere(k)]);
  // Ein Leckerli kostet nichts, bringt nichts und wird nirgends gezählt. Es macht nur Garfield glücklich.
  let happen = null;
  function fuettere(k) {
    if (happen) return; if (k.zustand !== 'sitz') wechsle(k, 'sitz'); k.denkt = -99; k.streich = 0; k.bis = Math.max(k.bis, zeit + 14); k.satt = zeit + 28; happen = { k, t: zeit, rest: 3, art: essen[Math.floor(Math.random() * 2) * 3] }; neu = true;
    const biss = () => { if (!happen) return; happen.rest--; const [x, y] = napf(k); streu(x, y, .12, ['#c98b4a', '#e8b878'], 5, .5, 3, .03); klang(180, 0, .07, .08, 'square', 90); if (happen.rest <= 0) happen = null; };
    if (RUHIG) { happen.rest = 1; setTimeout(() => { happen = null; neu = true; blase(k.x, k.y, 2.6, zieh('satt'), k.name); }, 1500); return; }
    const kau = [['tun', 7, .26], ['tun', 8, .26, biss], ['tun', 9, .26], ['tun', 8, .22]]; k.folge = [...(k.folge || []), ['tun', 0, .7], ...kau, ...kau, ...kau, ['tun', 2, .25, () => { herzen(k, 5); schnurre(); if (aktiv && sicht(k.x, k.y)) blase(k.x, k.y, 2.6, zieh('satt'), k.name); }], ['tun', 3, .35], ['tun', 2, .2], ['tun', 3, .35], ['sitz', 6, .7]];
  }
  const napf = (k) => [k.x + .98 * k.seite, k.y - .42];
  /** Welche zwei Bilder gerade gelten und wie weit das zweite schon da ist. */
  function haltung(k) {
    if (k.folge) { const [t, n, d] = k.folge[0], w = k.folge[1] || HALT[k.zustand] || (k.zustand === 'geh' ? ['geh', 0] : k.zustand === 'schlaf' ? ['lieg', 6] : ['lieg', 11]), q = klemm(((k.ft || 0) / d - .35) / .65, 0, 1); return [t, n, w[0], w[1], q * q * (3 - 2 * q)]; }
    const r = (p, a, m) => { const i = Math.floor(p) % m; return [a + i, a + (i + 1) % m, p % 1]; };
    if (k.zustand === 'geh') { const [a, b, f] = r(k.weg / wesen(k).schritt * 12, 0, 12); return ['geh', a, 'geh', b, f]; }
    if (k.zustand === 'schlaf') return ['lieg', 6, 'lieg', 7, .5 - .5 * Math.cos(k.takt * 1.5)];
    if (k.zustand === 'lieg') { const q = k.takt % 6; return ['lieg', 2, 'lieg', 3, q > 4.4 ? Math.sin((q - 4.4) / 1.6 * Math.PI) ** .5 : 0]; }
    if (k.zustand === 'ruecken') { const [a, b, f] = r(k.takt * 1.2, 11, 4); return ['lieg', a, 'lieg', b, f]; }
    const [a, b, f] = r(k.takt * 1.5, 0, 6); return ['sitz', a, 'sitz', b, f];
  }
  function maleGarfield(c, z, k) {
    const [ta, a, tb, b, f] = haltung(k), p = zeit - (k.plumps ?? -99), w = zeit - (k.knurr ?? -99); let breit = 1; if (!RUHIG) { if (p >= 0 && p < 2) breit += .07 * Math.exp(-p * 3) * Math.cos(p * 13); if (w >= 0 && w < 1.2) breit += .014 * Math.sin(w * 40) * (1 - w / 1.2); if (k.zustand === 'geh' && !k.folge) breit += .012 * Math.sin(k.weg / wesen(k).schritt * PI2 * 2); }
    const male = (t, n, al, mix) => bogenDa('garfield_' + t) && tier(c, z, 'garfield_' + t, n, k.x, k.y, 0, k.seite, 1, breit, al, true, mix) > 0, zwei = f > .02 && bogenDa('garfield_' + tb);
    if (male(ta, a, 1, zwei ? f : 0)) { if (zwei) male(tb, b, f, 0); if (c === maler) k.gezeigt = [ta, a]; } else if (k.gezeigt) male(...k.gezeigt, 1, 0); else fehlend++;
    if (k.zustand === 'schlaf' && !k.folge) schlafzeichen(c, z, k);
  }
  /** Was über Garfield schwebt: die Gedankenblase mit Essen und das Leckerli, das ihm vor die Pfoten fällt. */
  function maleHunger(c, z, k) { const q = zeit - (k.denkt ?? -99); if (q < 0 || q > 4.6 || !sicht(k.x, k.y)) return; const a = RUHIG ? 1 : klemm(q / .35, 0, 1) * klemm((4.6 - q) / .5, 0, 1), s = z * 1.25 / 300 * (RUHIG ? 1 : 1 - .25 * Math.exp(-q * 7) * Math.cos(q * 16)), sd = k.seite; c.bild(DENKT(k.essen), 0, 0, 300, 300, (u(k.x) + .5 * sd) * z, (v(k.y, 1.55) + (RUHIG ? 0 : .03 * Math.sin(q * 2.2))) * z, sd > 0 ? -60 * s : -240 * s, -290 * s, sd > 0 ? 240 * s : 60 * s, 10 * s, 1, 0, 0, 1, a, true); }
  function maleHappen(c, z) { const { k, t, rest, art } = happen, [x, y] = napf(k); if (!sicht(x, y)) return; const q = klemm((zeit - t) / .45, 0, 1), h = RUHIG ? 0 : 1.6 * (1 - q * q) + (q < 1 ? 0 : .12 * Math.exp(-(zeit - t - .45) * 6) * Math.abs(Math.sin((zeit - t - .45) * 11))), g = z * .52 / 160 * (.55 + .15 * rest); c.oval(u(x) * z, v(y) * z, z * .2, z * .07, '#143214', .25 * q); c.bild(ESSEN(art), 0, 0, 160, 160, u(x) * z, v(y, h) * z, -80 * g, -118 * g, 80 * g, 42 * g, 1, 0, 0, 1, 1, true); }
  // ---------- Stimmung ----------
  let zeit = 0, teilchen = [], futter = null, feder = null, federTag = ''; const jetzt = () => new Date();
  const nachUhr = () => { const h = jetzt().getHours() + jetzt().getMinutes() / 60; return h < 6 || h >= 21 ? 1 : h < 7.5 ? (7.5 - h) / 1.5 : h > 19 ? (h - 19) / 2 : 0; };
  let uhrNacht = nachUhr(), feiertag = false; const nacht = () => nachtHand ?? uhrNacht;
  const fest = () => { const d = jetzt(); return d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 26; }; feiertag = fest();
  const flocken = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: zuf(1.2, 3.4), v: zuf(.03, .08), p: zuf(0, 6) })), leucht = Array.from({ length: 46 }, () => ({ x: zuf(-21, 21), y: zuf(-20, 20), p: zuf(0, 6) }));
  // Goldene Feder: jeden Tag an einer anderen Stelle
  const tag = () => { const d = jetzt(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function federOrt() { let h = 7; for (const c of tag()) h = (h * 31 + c.charCodeAt(0)) % 9973; const o = Object.values(KN)[h % Object.keys(KN).length]; return { x: o[0] + ((h % 13) / 13 - .5) * 1.1, y: o[1] - .4 }; }
  // ---------- Zeichnen ----------
  // Was früher in jedem Bild neu gemalt wurde (Feder, Fisch, Schlafbuchstabe), wird einmal gemalt und dann wie ein Bild benutzt.
  const eigen = {}, gemalt = (n, b, h, f) => { if (eigen[n]?.gemalt === Maler.runde()) return eigen[n]; const c = document.createElement('canvas'); c.width = b; c.height = h; f(c.getContext('2d', { willReadFrequently: maler.art === 'gl' })); /* im normalen Speicher gemalt: Aus dem Grafikspeicher zurückgelesen, hielt das erste Erscheinen das Bild 85 ms an */ eigen[n] = Maler.quelle(c); eigen[n].gemalt = Maler.runde(); return eigen[n]; };
  const FEDER = () => gemalt('feder', 300, 400, (c) => { const z = 300; c.translate(150, 180); c.shadowColor = '#ffe27a'; c.shadowBlur = z * .25; const q = c.createLinearGradient(0, -z * .4, 0, z * .3); q.addColorStop(0, '#fff0a8'); q.addColorStop(.5, '#f2b632'); q.addColorStop(1, '#b8780f'); c.fillStyle = q; c.beginPath(); c.moveTo(0, z * .3); c.bezierCurveTo(z * .17, z * .1, z * .15, -z * .3, 0, -z * .42); c.bezierCurveTo(-z * .13, -z * .25, -z * .15, z * .08, 0, z * .3); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#8f5a08'; c.lineWidth = z * .018; c.beginPath(); c.moveTo(0, z * .4); c.lineTo(0, -z * .34); c.stroke(); });
  const FISCH = () => gemalt('fisch', 320, 160, (c) => { const z = 300; c.translate(180, 80); c.fillStyle = '#f47b30'; c.beginPath(); c.ellipse(0, 0, z * .3, z * .12, 0, 0, PI2); c.fill(); c.beginPath(); c.moveTo(-z * .25, 0); c.lineTo(-z * .48, -z * .15); c.lineTo(-z * .42, 0); c.lineTo(-z * .48, z * .15); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(z * .03, -z * .03, z * .11, z * .06, 0, 0, PI2); c.fill(); c.fillStyle = '#1d1430'; c.beginPath(); c.arc(z * .21, -z * .03, z * .02, 0, PI2); c.fill(); });
  const SCHLAF = () => gemalt('z', 64, 96, (c) => { c.fillStyle = '#fff'; c.font = '500 88px Fredoka,sans-serif'; c.fillText('z', 6, 80); });
  const HERZ = () => gemalt('herz', 64, 64, (c) => { c.fillStyle = '#ef6b8a'; c.beginPath(); c.moveTo(32, 56); c.bezierCurveTo(4, 36, 4, 10, 20, 9); c.bezierCurveTo(27, 9, 31, 14, 32, 19); c.bezierCurveTo(33, 14, 37, 9, 44, 9); c.bezierCurveTo(60, 10, 60, 36, 32, 56); c.fill(); c.fillStyle = '#ffffff90'; c.beginPath(); c.ellipse(19, 20, 5, 7, .5, 0, PI2); c.fill(); });
  const maleEssen = (c, art) => { const rund = (x, y, rx, ry, f, d = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, d, 0, PI2); c.fill(); }; // gemalt in 160 × 160
    if (art === 'fisch') { c.fillStyle = '#5b9fc4'; c.beginPath(); c.moveTo(112, 80); c.quadraticCurveTo(134, 62, 148, 48); c.quadraticCurveTo(142, 80, 148, 112); c.quadraticCurveTo(134, 98, 112, 80); c.fill(); rund(70, 80, 54, 31, '#74b9dc'); rund(66, 90, 44, 17, '#d8effa'); c.fillStyle = '#5b9fc4'; c.beginPath(); c.moveTo(58, 52); c.quadraticCurveTo(76, 30, 92, 54); c.fill(); rund(38, 74, 7, 7, '#fff'); rund(37, 74, 4, 4, '#1d1430'); c.strokeStyle = '#5b9fc4'; c.lineWidth = 4; c.lineCap = 'round'; for (const x of [64, 80, 96]) { c.beginPath(); c.arc(x, 78, 11, -1.1, 1.1); c.stroke(); } }
    if (art === 'keule') { c.save(); c.translate(80, 80); c.rotate(-.7); rund(56, -7, 11, 11, '#fff3dd'); rund(56, 8, 11, 11, '#fff3dd'); c.fillStyle = '#fff3dd'; c.fillRect(10, -8, 46, 17); rund(-18, 0, 44, 33, '#b8652a'); rund(-24, -8, 32, 20, '#d6843c'); rund(-32, -15, 12, 6, '#efb06c', -.3); c.restore(); }
    if (art === 'milch') { c.fillStyle = '#d5688a'; c.beginPath(); c.moveTo(18, 78); c.quadraticCurveTo(26, 128, 60, 130); c.lineTo(100, 130); c.quadraticCurveTo(134, 128, 142, 78); c.fill(); rund(80, 78, 62, 20, '#ee8fab'); rund(80, 80, 52, 14, '#fffdf6'); rund(66, 77, 18, 4, '#ffffff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(80, 118); c.bezierCurveTo(62, 106, 66, 96, 73, 97); c.quadraticCurveTo(79, 98, 80, 103); c.quadraticCurveTo(81, 98, 87, 97); c.bezierCurveTo(94, 96, 98, 106, 80, 118); c.fill(); }
    if (art === 'keks') { rund(80, 84, 54, 50, '#b97a3c'); rund(80, 79, 54, 49, '#dda25c'); for (const [x, y, r] of [[56, 62, 9], [92, 56, 8], [108, 86, 9], [72, 92, 8], [92, 110, 7], [48, 92, 6]]) { rund(x, y, r, r * .85, '#5c3317'); rund(x - 2, y - 3, r * .35, r * .25, '#8d5b36'); } }
    if (art === 'kaese') { c.fillStyle = '#f0b32e'; c.beginPath(); c.moveTo(16, 82); c.lineTo(144, 82); c.lineTo(144, 122); c.lineTo(16, 122); c.fill(); c.fillStyle = '#ffd766'; c.beginPath(); c.moveTo(16, 82); c.lineTo(112, 38); c.quadraticCurveTo(138, 44, 144, 82); c.fill(); rund(48, 104, 11, 9, '#cf9119'); rund(92, 108, 8, 7, '#cf9119'); rund(122, 98, 9, 8, '#cf9119'); rund(104, 64, 10, 6, '#e8b53d'); } };
  const ESSEN = (a) => gemalt('essen_' + a, 160, 160, (c) => maleEssen(c, a));
  const DENKT = (a) => gemalt('denkt_' + a, 300, 300, (c) => { c.shadowColor = '#3a2a3550'; c.shadowBlur = 14; c.shadowOffsetY = 5; c.fillStyle = '#fffdf8'; c.beginPath(); for (const [x, y, r] of [[92, 112, 58], [150, 84, 66], [212, 112, 58], [190, 158, 50], [120, 162, 52]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, PI2); } c.fill(); for (const [x, y, r] of [[88, 226, 18], [66, 264, 11]]) { c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); } c.shadowColor = 'transparent'; c.save(); c.translate(76, 42); c.scale(.95, .95); maleEssen(c, a); c.restore(); });
  function sprite(c, z, n, x, y, gr = 1, neig = 0) { const m = D.einzel[n], q = bilder[n]?.da; if (!q) { fehlend++; return; } const s = z * gr / m[4]; c.bild(q, 0, 0, q.w, q.h, u(x) * z, v(y) * z, -m[2] * s, -m[3] * s, (m[0] - m[2]) * s, (m[1] - m[3]) * s, 1, 0, neig, 1, 1, !gezeigt); }
  function tier(c, z, n, i, x, y, zz, seite, gr = 1, breit = 1, alpha = 1, sofort = !gezeigt, blende = 0) { const t = D.tiere[n], q = bilder[n]?.da; if (!q) { fehlend++; return 0; } const f = t.f[i], s = z * gr / t.ppu; return c.bild(q, f[0], f[1], f[2], f[3], u(x) * z, v(y, zz) * z, -f[4] * s, -f[5] * s, (f[2] - f[4]) * s, (f[3] - f[5]) * s, seite * breit, 0, 0, 1 / breit, alpha, sofort, blende); }
  let fehlend = 0, offeneKacheln = 0, sl = 0, so = 0, sr = 0, su = 0; const sicht = (x, y) => { const pu = u(x), pv = v(y); return pu > sl && pu < sr && pv > so && pv < su; };
  const GEHT = [0, 1, 2, 3, 4, 3, 2, 1], BOGEN = ['#ff6b6b', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'];
  function maleKatze(c, z, t) { // Gehen und Schwanzwedeln blenden weich von Bild zu Bild
    const w = t.weg / wesen(t).schritt * 12, s = t.takt * 2, n = 'katze_' + t.f; let i, j = -1, f = 0; if (t.zustand === 'geh') { i = Math.floor(w) % 12; j = (i + 1) % 12; f = w % 1; } else if (t.zustand === 'sitz') { if (t.takt % 5 > 4.8) i = 17; else { i = 12 + GEHT[Math.floor(s) % 8]; j = 12 + GEHT[(Math.floor(s) + 1) % 8]; f = s % 1; } } else { i = 18; j = 19; f = .5 - .5 * Math.cos(t.takt * 2.2); }
    const mix = j >= 0 && f > .02 && !RUHIG; if (tier(c, z, n, i, t.x, t.y, 0, t.seite, .95, 1, 1, !gezeigt, mix ? f : 0) >= 1 && mix) tier(c, z, n, j, t.x, t.y, 0, t.seite, .95, 1, f, true); if (t.zustand === 'schlaf') schlafzeichen(c, z, t);
  }
  function schlafzeichen(c, z, t) { const q = SCHLAF(), s = z * .22 / 88; for (let k = 0; k < 3; k++) { const w = (zeit * .4 + k / 3) % 1; c.bild(q, 0, 0, 64, 96, (u(t.x) + .45 * t.seite + w * .3) * z, (v(t.y) - .7 - w * .7) * z, -6 * s, -80 * s, 58 * s, 16 * s, 1, 0, 0, 1, 1 - w, true); } }
  function maleDing(c, z, d) {
    if (d.art === 'keim') { const q = (zeit * .5) % 1; for (let k = 0; k < (RUHIG ? 1 : 2); k++) { const w = RUHIG ? .6 : (q + k / 2) % 1; c.oval(u(d.x) * z, v(d.y) * z, z * (.25 + .55 * w), z * (.25 + .55 * w) * SIN, '#fffae1', .95 * (1 - w), z * .05); } }
    let gr = d.gr, n = 0;
    if (d.art !== 'bau') { if (!RUHIG) n = .028 * Math.sin(zeit * 1.1 + d.x * .5 + d.ph * .3) + .012 * Math.sin(zeit * 2.7 + d.ph); if (d.i >= neuVon) { const q = klemm((zeit - neuSeit - (d.i - neuVon) * neuAb) / 1.1, 0, 1); gr *= q < 1 ? 1 - Math.pow(1 - q, 3) * Math.cos(q * 7) : 1; if (gr <= 0) return; } if (d.wackel) { const q = zeit - d.wackel; if (q > 4) d.wackel = 0; else n += .16 * Math.exp(-q * 2.4) * Math.sin(q * 14); } }
    else if (d.baum && !RUHIG) n = .008 * Math.sin(zeit * .8 + d.x);
    sprite(c, z, d.name, d.x, d.y, gr, n);
  }
  // Kurz bevor etwas ins Bild kommt, wird sein Bild wieder entschlüsselt. Was 45 Sekunden außer Sicht war, gibt seinen Grafikspeicher frei.
  const bald = (x, y, n) => { const pu = u(x), pv = v(y), q = bilder[n]?.da; if (q && maler.art === 'gl' && !q.tex && !q.bm && !q.wartet && pu > sl - 5 && pu < sr + 5 && pv > so - 6 && pv < su + 6) Maler.vorbereiten(q); }; let geruht = 0;
  const boden = [];
  function zeichne(c, k, b, h, viel) {   // c: Maler, k: Kamera in Zielpixeln
    const z = k.z, l = k.u - b / 2 / z, o = k.v - h / 2 / z, N = nacht(); fehlend = offeneKacheln = 0; sl = l - 3.4; sr = l + b / z + 3.4; so = o - 1.5; su = o + h / z + 4.6;
    c.beginn(b, h, -l * z, -o * z, N > 0 ? [1 - 150 / 255 * N, 1 - 128 / 255 * N, 1 - 62 / 255 * N] : null, performance.now(), viel);
    // Karte: Kacheln, darunter die grobe Karte, solange eine Kachel fehlt oder noch einblendet
    const fein = z > 56, i0 = Math.max(0, Math.floor(l * KP / KG)), i1 = Math.min(Math.ceil(KW / KG), Math.ceil((l + b / z) * KP / KG)), j0 = Math.max(0, Math.floor(o * KP / KG)), j1 = Math.min(Math.ceil(KH / KG), Math.ceil((o + h / z) * KP / KG)), basis = bilder.karte?.da, seit = performance.now() - 240; let ganz = fein;
    if (fein) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const t = kachel(i, j); if (!t) { offeneKacheln++; ganz = false; } else if (c.art === 'gl' ? !t.tex || t.seit > seit : !t.stufen || t.seit > seit) ganz = false; }
    if (basis && !ganz) { const f = basis.w * KP / KW, a = Math.max(0, l * f), e = Math.max(0, o * f), bb = Math.min(basis.w - a, b / z * f), hh = Math.min(basis.h - e, h / z * f); c.bild(basis, a, e, bb, hh, a / f * z, e / f * z, 0, 0, bb / f * z, hh / f * z, 1, 0, 0, 1, 1, true); }
    if (fein) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const t = kachel(i, j); if (t) c.bild(t, 0, 0, t.w, t.h, i * KG / KP * z, j * KG / KP * z, 0, 0, t.w / KP * z + .6, t.h / KP * z + .6, 1, 0, 0, 1, 1, !gezeigt); }
    // Glitzern auf dem Teich
    const [tx, ty, tr] = P.teich; if (sicht(tx, ty)) for (let i = 0; i < 5; i++) { const q = (zeit * .12 + i / 5) % 1, a = i * 2.3; c.oval(u(tx + tr * .55 * Math.cos(a)) * z, v(ty + tr * .5 * Math.sin(a)) * z, q * z * .7, q * z * .7 * SIN, '#ffffff', .35 * (1 - q) * .7, z * .025); }
    // Alles, was steht, von hinten nach vorn. Dinge sind schon sortiert, nur die wenigen Tiere werden eingereiht.
    boden.length = 0; for (const t of katzen) boden.push(t); for (const t of tauben) if (t.zustand !== 'flug') boden.push(t); boden.sort((p, q) => q.y - p.y); let w = 0;
    const tiereBis = (y) => { while (w < boden.length && boden[w].y > y) { const t = boden[w++]; if (!sicht(t.x, t.y)) { if (t.f !== 'garfield') bald(t.x, t.y, (t.name ? 'katze_' : 'taube_') + t.f); continue; } if (t.f === 'garfield') { maleGarfield(c, z, t); if (happen) maleHappen(c, z); } else if (t.name) maleKatze(c, z, t); else tier(c, z, 'taube_' + t.f, (t.takt % 2.6) < 1.1 && Math.floor(t.takt * 5) % 2 ? 11 : 10, t.x, t.y, 0, t.seite, .8); } };
    for (const d of reihe) { tiereBis(d.y); if (sicht(d.x, d.y)) maleDing(c, z, d); else bald(d.x, d.y, d.name); } tiereBis(-1e9);
    if (feder && sicht(feder.x, feder.y)) { const s = z / 300; c.bild(FEDER(), 0, 0, 300, 400, u(feder.x) * z, v(feder.y, .16 + .06 * Math.sin(zeit * 2)) * z, -150 * s, -180 * s, 150 * s, 220 * s, Math.cos(.6), -Math.sin(.6), Math.sin(.6), Math.cos(.6), 1, true); }
    for (const f of falter) { if (!sicht(f.x, f.y)) continue; const n = 'falter' + f.k, m = D.einzel[n], q = bilder[n]?.da; if (!q) { fehlend++; continue; } const s = z * .42 / m[4], fl = RUHIG ? .8 : .25 + .75 * Math.abs(Math.sin(zeit * 9 + f.ph)), a = .3 * Math.sin(zeit + f.ph), co = Math.cos(a), si = Math.sin(a), X = u(f.x) * z, Y = v(f.y, f.z) * z; c.oval((u(f.x) + .3) * z, v(f.y - .1) * z, z * .13 * fl, z * .05, '#143214', .18); for (let sd = 1; sd > -2; sd -= 2) c.bild(q, 0, 0, q.w, q.h, X, Y, -m[2] * s, -m[3] * s, (m[0] - m[2]) * s, (m[1] - m[3]) * s, co * sd * fl, si * sd * fl, -si, co, 1, !gezeigt); c.oval(X, Y, z * .018, z * .1, '#2b1c26', 1, 0, a); }
    // Fliegende Tauben über allem
    for (const t of tauben) if (t.zustand === 'flug') c.oval((u(t.x) + t.z * .35) * z, v(t.y + t.z * .3) * z, z * .34, z * .13, '#0f2d14', klemm(.3 - t.z * .03, .08, .3));
    for (const t of tauben) if (t.zustand === 'flug') tier(c, z, 'taube_' + t.f, Math.floor(t.takt * 15) % 10, t.x, t.y, t.z, t.seite, .95);
    if (S.serie >= 7) for (let i = 0; i < 6; i++) { const r = z * (5.6 - i * .16); c.oval(u(0) * z, v(1) * z, r, r, BOGEN[i], .34, z * .16, 0, true); }
    // Wolkenschatten und Tageszeit
    if (N < .6) for (let i = 0; i < 3; i++) c.schein(((zeit * .35 + i * 19) % (W + 24) - 12) * z, (5 + i * 9) * z, z * 6.5, z * 3.25, '#142d32', .17);
    c.tagEnde();
    if (N > 0) { const glanz = (x, y, zz, r, f, a) => c.schein(u(x) * z, v(y, zz) * z, r * z, r * z, f, klemm(a, 0, 1), true);
      for (const d of dinge) if (d.laterne && sicht(d.x, d.y)) { glanz(d.x, d.y, 1.75, 2.9, '#ffb050', .5 * N); glanz(d.x, d.y, 1.75, .55, '#ffe8aa', .9 * N); }
      for (const f of leucht) if (sicht(f.x, f.y)) glanz(f.x + .8 * Math.sin(zeit * .4 + f.p), f.y + .6 * Math.cos(zeit * .3 + f.p * 2), .8 + .4 * Math.sin(zeit * .7 + f.p), .22, '#d6ff78', N * (.45 + .45 * Math.sin(zeit * 2 + f.p * 3))); }
    for (const k of katzen) if (k.f === 'garfield') maleHunger(c, z, k);
    for (const t of teilchen) if (t.herz) { const g = t.r * z / 32; c.bild(HERZ(), 0, 0, 64, 64, t.x * z, t.y * z, -32 * g, -32 * g, 32 * g, 32 * g, 1, 0, 0, 1, Math.min(1, t.l * 1.6), true); } else c.oval(t.x * z, t.y * z, t.r * z, t.r * z * .65, t.f, Math.min(1, t.l), 0, t.l * 3);
    if (fisch && !viel) { const q = klemm((zeit - fisch.t) / 1.1, 0, 1), a = Math.atan2(-Math.cos(Math.PI * q) * 2, 1.2), s = z / 300, co = Math.cos(a), si = Math.sin(a); c.bild(FISCH(), 0, 0, 320, 160, (fisch.u + (q - .5) * 1.2) * z, (fisch.v - Math.sin(Math.PI * q) * .9) * z, -180 * s, -80 * s, 140 * s, 80 * s, co, si, -si, co, 1, true); }
    if (feiertag) { const s = c === maler ? dpr : b / 420; for (const f of flocken) c.oval(((f.x + .02 * Math.sin(zeit * .6 + f.p) + 1) % 1) * b + l * z, ((f.y + (RUHIG ? 0 : zeit * f.v)) % 1) * h + o * z, f.r * s, f.r * s, '#ffffff', .85); }
    c.ende(); if (kacheln.size) c.raeume([...kacheln.values()].map((t) => t.da).filter(Boolean), 5); if (c === maler && gezeigt && zeit - geruht > 5) { geruht = zeit; const da = Object.entries(bilder).filter(([n, p]) => p.da && n !== 'karte'), sein = (n) => n.startsWith('garfield_'); c.ruhen(da.filter(([n]) => !sein(n)).map(([, p]) => p.da), 45000); c.ruhen(da.filter(([n]) => sein(n)).map(([, p]) => p.da), 15000); /* von Garfields vier Bögen braucht er immer nur einen oder zwei */ }
  }
  // ---------- Blasen, Brief, Ton ----------
  let blasen = null; const stelleBlase = () => { const { e, x, y, z, b } = blasen; e.style.left = klemm((u(x) - cam.u) * cam.z + B / 2, b + 8, B - b - 8) + 'px'; e.style.top = Math.max(120, (v(y, z) - cam.v) * cam.z + HH / 2 - 10) + 'px'; };
  function blase(x, y, z, text, klein, dauer = 3200, tun) { if (MINI) return; neu = true; const e = document.createElement('div'); e.className = 'blase'; e.setAttribute('role', 'status'); e.append(text); if (klein) { const s = document.createElement('small'); s.textContent = klein; e.append(s); } if (tun) { const k = document.createElement('button'); k.textContent = tun[0]; k.onclick = () => { e.remove(); if (blasen?.e === e) blasen = null; tun[1](); }; e.append(k); } document.querySelectorAll('.blase').forEach((q) => q.remove()); document.body.append(e); blasen = { e, x, y, z, b: e.offsetWidth / 2 }; setTimeout(() => { e.remove(); if (blasen?.e === e) blasen = null; }, dauer); }
  function brief(titel, text, bild) { document.querySelectorAll('.blase').forEach((q) => q.remove()); const b = $('brief'), i = b.firstChild; i.textContent = ''; const h = document.createElement('h2'); h.textContent = titel; i.append(h); if (bild) i.append(bild); const p = document.createElement('p'); p.style.margin = '8px 0 0'; p.textContent = text; i.append(p); const k = document.createElement('button'); k.textContent = 'Schließen'; let eigener = false; const seit = performance.now(); k.onpointerdown = () => { eigener = true; }; k.onclick = (e) => { if (eigener || !e.detail || performance.now() - seit > 400) briefZu(); }; /* der Klick, der noch zum öffnenden Tipp gehört, schließt den Brief nicht */ i.append(k); b.classList.add('an'); if (!$('ui').inert) vorher = document.activeElement; $('ui').inert = true; k.focus(); return i; }
  let vorher, nachBrief = null; const briefZu = () => { $('brief').classList.remove('an'); $('ui').inert = false; vorher?.focus?.(); const n = nachBrief; nachBrief = null; n?.(); };
  let ac; const klang = (f, t, d, l = .08, art = 'sine', bis) => { if (!ton) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac ??= new A(); ac.resume?.(); const o = ac.createOscillator(), v_ = ac.createGain(), s = ac.currentTime + t; o.type = art; o.frequency.setValueAtTime(f, s); if (bis) o.frequency.exponentialRampToValueAtTime(bis, s + d); v_.gain.setValueAtTime(0, s); v_.gain.linearRampToValueAtTime(l, s + .02); v_.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(v_).connect(ac.destination); o.start(s); o.stop(s + d + .02); };
  const GEHEIM = 9; function fund(id, text) { if (S.funde.includes(id)) return; S.funde = [...S.funde, id]; melde({ typ: 'fund', id }); const sag = () => { if (!aktiv) return; if ($('brief').classList.contains('an')) nachBrief = sag; else blase(cam.u - W / 2, yVon(cam.v - HH / 4 / cam.z), 0, 'Geheimnis entdeckt: ' + text, S.funde.length + ' von ' + GEHEIM, 3600); }; setTimeout(sag, 1900); }
  const BRIEFE = ['Ein Kapitel nach dem anderen. Auch Rosen gehen nicht an einem Tag auf.', 'Pause ist kein Aufgeben. Selbst Katzen wissen das.', 'Heute schon etwas verstanden, das gestern noch schwer war?', 'Du musst nicht alles schaffen. Nur den nächsten Schritt.', 'Trink einen Schluck Wasser. Der Garten tut es auch.', 'Irgendwann erklärst du das jemandem, und es klingt ganz leicht.', 'Fehler sind Dünger. Riecht komisch, hilft aber.', 'Zwanzig Minuten reichen für eine Blume.', 'Was du heute lernst, blüht in der Prüfung.', 'Die Tauben haben abgestimmt: Du machst das gut.'];
  const streu = (x, y, zz, f, n, st = 1.6, gr = 0, r = .07) => { for (let i = 0; i < n; i++) teilchen.push({ x: u(x) + zuf(-st, st) * .5, y: v(y, zz) + zuf(-st, st) * .3, vx: zuf(-.5, .5) * st, vy: gr ? zuf(-2.6, -1) : zuf(.4, 1.1), g: gr, l: zuf(1.2, 3), r: zuf(.6, 1.2) * r, f: f[i % f.length] }); };
  let kerne = 0;
  function tipp(px, py) {
    const pu = cam.u + (px - B / 2) / cam.z, pv = cam.v + (py - HH / 2) / cam.z, nah = (x, y, z, r) => Math.hypot(pu - u(x), pv - v(y, z)) < Math.max(r, 24 / cam.z);
    if (feder && nah(feder.x, feder.y, .1, .4)) { streu(feder.x, feder.y, .3, ['#ffe27a', '#f2b632', '#fff'], 26, 1.4, 3); S.federn = [...S.federn, tag()]; feder = null; melde({ typ: 'feder', tag: tag() }); [660, 880, 1320].forEach((f, i) => klang(f, i * .1, .5)); blase(pu - W / 2, yVon(pv), .4, 'Die goldene Feder von heute!', S.federn.length === 1 ? 'Morgen liegt eine neue an einem anderen Ort.' : S.federn.length + ' Federn gesammelt', 4200); return fund('feder', 'Goldene Feder'); }
    for (const k of katzen) if (nah(k.x, k.y, .5, wesen(k).rund ? .85 : .65)) { if (k.f === 'garfield') return streichle(k); k.streich = zeit - (k.zuletzt ?? -99) < 12 ? k.streich + 1 : 1; k.zuletzt = zeit; if (k.streich >= 5) { k.zustand = 'schlaf'; k.bis = zeit + 25; blase(k.x, k.y, 1.1, k.name + ' schläft jetzt ein.', 'Pst.'); fund('katze', 'Katzenschlaf'); } else { if (k.zustand !== 'schlaf') k.zustand = 'sitz'; k.bis = zeit + 7; k.takt = 0; blase(k.x, k.y, 1.35, k.name, wesen(k).sagt[k.streich - 1]); } for (let i = 0; i < 14; i++) klang(55 + (i % 2) * 8, i * .09, .09, .12, 'sawtooth'); return; }
    for (const t of tauben) if (nah(t.x, t.y, t.z + .3, .5)) { start(t); klang(420, 0, .25, .07, 'sine', 330); klang(400, .3, .35, .07, 'sine', 300); brief('Taubenpost', BRIEFE[Math.floor(Math.random() * BRIEFE.length)]); return fund('taube', 'Taubenpost'); }
    const [tx, ty, tr] = P.teich, vorn = [...dinge].sort((a, b) => a.y - b.y);
    for (const d of vorn) {
      const m = D.einzel[d.name], s = d.gr / m[4], x0 = u(d.x) - m[2] * s, y0 = v(d.y) - m[3] * s, bw = d.art === 'bau' ? { laterne: .5, bogen: 1.3, kirschbaum: 1.6, baum: 1.6, taubenhaus: .8, brunnen: 1.6, pavillon: 2, vogel: 1, bank: .9, korb: .6 }[d.name] : .62; if (Math.abs(pu - u(d.x)) > bw || pv < y0 || pv > v(d.y) + (d.name === 'brunnen' ? 1 : .3)) continue;
      if (d.art === 'keim') { const r = STUFE - S.minuten % STUFE; d.wackel = zeit; return blase(d.x, d.y, 1, 'Hier wächst: ' + artname(P.plaetze[d.i][0]), 'Noch ' + r + ' Min. Lernzeit'); }
      if (d.art === 'blume') { d.wackel = zeit; const w = S.daten[d.i]; blase(d.x, d.y, /sonnen/.test(d.name) ? 2.6 : 1.6, artname(d.name), vorschau ? 'Vorschau' : w ? 'Gewachsen am ' + new Date(w).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Aus 20 Minuten Lernzeit'); klang(520 + (d.i % 8) * 60, 0, .4, .06, 'triangle'); if (/sonnen/.test(d.name) && ++kerne >= 3 && tauben.length) { kerne = 0; futter = { x: d.x, y: d.y - 1.2, bis: zeit + 9 }; streu(d.x, d.y, 1.6, ['#3a2412', '#6b4a24'], 22, 1.2, 3, .05); tauben.forEach((t) => start(t, [futter.x, futter.y])); fund('kerne', 'Taubenfutter'); } return; }
      if (d.name === 'laterne') { nachtHand = nacht() > .5 ? 0 : 1; werk(); klang(300, 0, .12, .1, 'square'); return fund('laterne', 'Lichtschalter'); }
      if (d.name === 'brunnen') { streu(d.x, d.y, 1.4, ['#e9faff', '#bfe9f7', '#ffd65c'], 34, 1.8, 4); klang(900, 0, .3, .08, 'sine', 1500); blase(d.x, d.y, 2, 'Eine Münze für einen Wunsch.', 'Er bleibt geheim.'); return fund('brunnen', 'Wunschbrunnen'); }
      if (/baum/.test(d.name)) { streu(d.x, d.y, 3, d.name === 'baum' ? ['#8acb60', '#4f9a45'] : ['#ffc3d8', '#ff9fc2', '#ffe3ec'], 70, 3); return fund('baum', 'Blütenregen'); }
      if (d.name === 'vogel') { [784, 1047, 932, 1175].forEach((f, i) => klang(f, i * .32, .42, .1)); blase(d.x, d.y, 3.6, 'Möge die Lernzeit stets mit dir sein.', 'Der goldene Vogel'); return fund('vogel', 'Goldener Vogel'); }
      if (d.name === 'taubenhaus') { tauben.forEach((t) => start(t)); return blase(d.x, d.y, 3.6, 'Hier wohnen die Tauben.', tauben.length + ' sind eingezogen.'); }
      if (d.name === 'korb' && katzen.length) { const k = katzen[0]; k.x = d.x; k.y = d.y - .05; k.ort = 'e'; k.von = k.ziel = null; k.zustand = 'schlaf'; k.bis = zeit + 20; return blase(d.x, d.y, 1, k.name + ' macht ein Nickerchen.'); }
      return blase(d.x, d.y, { pavillon: 4, bogen: 3.2, bank: 1.1 }[d.name] || 1, { pavillon: 'Der Rosenpavillon', bogen: 'Der Rosenbogen', bank: 'Eine Bank für die Pause', korb: 'Ein leeres Körbchen' }[d.name] || '', d.name === 'korb' ? 'Wer hier wohl einzieht?' : '');
    }
    for (const f of falter) if (nah(f.x, f.y, f.z, .3)) { f.a += 2.5; return blase(f.x, f.y, f.z + .2, 'Husch!'); }
    if (Math.hypot(pu - u(tx), (pv - v(ty)) / SIN) < tr) { streu(pu - W / 2, yVon(pv), .1, ['#e9faff', '#9fdcee'], 22, 1, 5); fisch = { u: pu, v: pv, t: zeit }; klang(500, 0, .18, .1, 'sine', 160); return fund('teich', 'Der Koi im Teich'); }
  }
  let fisch = null;
  // ---------- Bedienung ----------
  const finger = new Map(); let ab = null, schwung = null, abstand = 0;
  const aufGarfield = (px, py) => { const k = katzen.find((k) => k.f === 'garfield'); return k && Math.hypot(cam.u + (px - B / 2) / cam.z - u(k.x), (cam.v + (py - HH / 2) / cam.z - v(k.y, .5)) * 1.15) < Math.max(.72, 22 / cam.z) ? k : null; };
  if (!MINI) {
    const spanne = () => { if (finger.size !== 2) return 0; const [a, b] = [...finger.values()]; return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])); };
    cv.addEventListener('pointerdown', (e) => {
      if (e.isPrimary) finger.clear(); // der erste Finger liegt auf: Ein früherer, dessen Ende verloren ging, zählt nicht mehr
      cv.setPointerCapture?.(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]);
      const rollt = !!tour || !!schwung && Math.hypot(schwung.x, schwung.y) > .05; ziel = schwung = tour = null; // Anhalten ist kein Antippen
      ab = finger.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp, weit: false, rollt, kraul: rollt ? null : aufGarfield(e.clientX, e.clientY), strich: 0 } : null; abstand = spanne();
    });
    cv.addEventListener('pointermove', (e) => { const f = finger.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; if (ab?.kraul && finger.size === 1) { if (aufGarfield(f[0], f[1])) { ab.strich += Math.hypot(dx, dy); if (ab.strich > 14) ab.weit = true; if (ab.strich > (ab.naechster ?? 70)) { ab.naechster = ab.strich + 170; streichle(ab.kraul, true); if (ab.kraul.zustand === 'schlaf') ab.naechster = Infinity; /* eingeschlafen: Derselbe Finger weckt ihn nicht gleich wieder */ } return; } ab.kraul = null; ab.weit = true; } /* auf Garfield streicht der Finger, daneben schiebt er die Karte */ if (ab && Math.hypot(f[0] - ab.x, f[1] - ab.y) > 8) ab.weit = true; const n = finger.size; if (n === 1 && !ab?.weit) return; cam.u -= dx / cam.z / n; cam.v -= dy / cam.z / n; if (n === 2) { const [a, b] = [...finger.values()], d = spanne(); if (abstand) zoome(d / abstand, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); abstand = d; } else { const t = performance.now(), dt = Math.max(1, t - (schwung?.t ?? t - 16)), q = schwung && dt < 100 ? Math.min(1, dt / 40) : 1; schwung = { x: (schwung?.x ?? 0) * (1 - q) + dx / dt * q, y: (schwung?.y ?? 0) * (1 - q) + dy / dt * q, t }; } grenzen(); neu = true; });
    const los = (e) => { if (!finger.delete(e.pointerId)) return; abstand = spanne(); if (finger.size === 1) { const [[x, y]] = finger.values(); ab = { x, y, t: e.timeStamp, weit: true, rest: true }; schwung = null; return; } /* nach dem Zoomen schiebt der liegende Finger weiter */ if (e.type === 'pointerup' && ab && !ab.weit && !ab.rollt && e.timeStamp - ab.t < 600) { schwung = null; tipp(e.clientX, e.clientY); } if (schwung && (e.type !== 'pointerup' || performance.now() - schwung.t > 60 || RUHIG || (ab?.rest && e.timeStamp - ab.t < 120))) schwung = null; /* kurz nacheinander abgehobene Finger sind kein Wurf */ if (!finger.size) ab = null; };
    cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los); cv.addEventListener('wheel', (e) => { e.preventDefault(); ziel = null; tour = null; zoome(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); }, { passive: false });
    addEventListener('keydown', (e) => { if ($('brief').classList.contains('an')) { if (e.key === 'Escape') briefZu(); return; } const s = 60 / cam.z, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (k) { cam.u += k[0]; cam.v += k[1]; grenzen(); neu = true; } if (e.key === '+') zoome(1.2, B / 2, HH / 2); if (e.key === '-') zoome(1 / 1.2, B / 2, HH / 2); });
  }
  function zoome(f, x, y) { const pu = cam.u + (x - B / 2) / cam.z, pv = cam.v + (y - HH / 2) / cam.z; cam.z = klemm(cam.z * f, minZ(), maxZ()); cam.u = pu - (x - B / 2) / cam.z; cam.v = pv - (y - HH / 2) / cam.z; grenzen(); neu = true; }
  const ORTE = [['Überblick', null, 0, 0, 1], ['Rosen', 'rose1', -14.5, 13.4, 44], ['Orchideen', 'orchidee1', 13.9, 13.4, 44], ['Sonnenblumen', 'sonnenblume1', -14.6, -12, 44], ['Bunte Beete', 'tulpen', 14.6, -12, 44], ['Brunnen', null, 0, 0, 50]], zo = (z) => z === 1 ? minZ() : Math.max(minZ(), z * Math.min(B, 700) / 390);
  const IC = { mond: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>', sonne: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>', ton: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', aus: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>', foto: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>', tour: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>' };
  let tour = null;
  function knopf(text, bild, auf, o = {}) { const b = document.createElement('button'); if (o.icon) { b.className = text ? '' : 'rund'; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[o.icon]}</svg>`; } if (bild) { const i = new Image(); i.src = pfad(bild); i.alt = ''; b.append(i); } if (text) b.append(text); if (o.name) b.setAttribute('aria-label', o.name); if ('an' in o) b.setAttribute('aria-pressed', o.an); b.onclick = auf; return b; }
  function werk() {
    neu = true; if (MINI) return; const w = $('werk'), fokus = [...w.children].indexOf(document.activeElement); w.textContent = ''; const n = nacht() > .5;
    w.append(knopf(vorschau ? 'Zu meinem Garten' : 'Vorschau: alles blüht', null, () => { vorschau = !vorschau; neuVon = 1e9; baue(); banner(); werk(); flug(0, -1, vorschau ? zo(1) : zo(50)); }, { an: vorschau }), knopf('', null, () => { nachtHand = nacht() > .5 ? 0 : 1; werk(); }, { icon: n ? 'sonne' : 'mond', name: n ? 'Tag machen' : 'Nacht machen' }), knopf('', null, () => { let i = 0; const los = () => { const o = ORTE[1 + i % 5]; flug(o[2], o[3], zo(o[4]), 4200); i++; }; if (tour) tour = null; else { tour = { n: performance.now() + 6200, los: () => { if (i >= 5) { tour = null; flug(0, 0, zo(1), 3000); } else { los(); tour.n = performance.now() + 6200; } } }; los(); } }, { icon: 'tour', name: 'Rundgang' }), knopf('', null, () => { ton = !ton; if (!ton) ac?.suspend?.(); werk(); klang(660, 0, .3); }, { icon: ton ? 'ton' : 'aus', name: ton ? 'Ton ausschalten' : 'Ton einschalten' }));
    if (!S.nativ) w.append(knopf('', null, fotos, { icon: 'foto', name: 'Foto in 4K' }));
    w.children[fokus]?.focus();
    if (!$('orte').firstChild) for (const [t, b, x, y, z] of ORTE) $('orte').append(knopf(t, b, () => { tour = null; flug(x, y, zo(z)); }));
  }
  function banner() {
    const b = $('banner'), n = anzahl(); b.textContent = ''; const s = document.createElement('small'), i = document.createElement('i'), q = document.createElement('u');
    if (vorschau) { b.append('Vorschau: So blüht alles'); s.textContent = 'Dein echter Garten wächst mit jeder Lernzeit.'; b.append(s); return; }
    if (n >= P.plaetze.length) { b.append('Dein Garten ist komplett'); s.textContent = n + ' Blumen, alle selbst erlernt'; b.append(s); return; }
    b.append(n === 0 ? 'Hier wächst deine Lernzeit' : n + (n === 1 ? ' Blume' : ' Blumen') + ' im Garten'); s.textContent = `Noch ${STUFE - S.minuten % STUFE} Min. bis: ${artname(P.plaetze[n][0])}`; q.style.width = (S.minuten % STUFE) / STUFE * 100 + '%'; i.append(q); b.append(s, i);
  }
  // ---------- Foto in 4K ----------
  function fotos() { const i = brief('Foto in 4K', 'Der Ausschnitt, den du gerade siehst, als Hintergrundbild.'), z = i.lastChild; for (const [t, b, h] of [['Fürs Handy, 2160 × 3840', 2160, 3840], ['Für den Laptop, 3840 × 2160', 3840, 2160]]) { const k = knopf(t, null, async () => { k.textContent = 'Wird aufgenommen …'; const f = await foto(b, h); if (!f) { k.textContent = 'Hat nicht geklappt'; return; } zeig(f); }); i.insertBefore(k, z); } z.style.background = '#f3dfe6'; z.style.color = '#3a2a35'; }
  async function foto(b, h) {
    const k = { u: cam.u, v: cam.v, z: Math.max(b / (B / cam.z), h / (HH / cam.z)) * 1 }; k.z = Math.max(k.z, b / W, h / H); k.u = klemm(k.u, b / 2 / k.z, W - b / 2 / k.z); k.v = klemm(k.v, h / 2 / k.z, H - h / 2 / k.z);
    const c = document.createElement('canvas'); c.width = b; c.height = h; const g = c.getContext('2d'); if (!g) return null; const x = Maler.flach(g, true); for (let i = 0; i < 40; i++) { zeichne(x, k, b, h, true); if (!offeneKacheln) break; /* auch auf Kacheln warten, die nach einem Fehler neu geladen werden */ await new Promise((r) => setTimeout(r, 200)); } zeichne(x, k, b, h, true);
    return new Promise((r) => c.toBlob((q) => { c.width = c.height = 1; r(q); }, 'image/jpeg', .93));
  }
  let fotoUrl; function zeig(f) { if (fotoUrl) URL.revokeObjectURL(fotoUrl); const url = fotoUrl = URL.createObjectURL(f), im = new Image(); im.src = url; im.alt = 'Foto vom Garten'; const i = brief('Dein Gartenfoto', 'Speichern und als Hintergrund einstellen.', im), datei = new File([f], 'garten-4k.jpg', { type: 'image/jpeg' }); i.insertBefore(knopf('Speichern', null, () => { if (navigator.canShare?.({ files: [datei] })) navigator.share({ files: [datei] }).catch(() => {}); else { const a = document.createElement('a'); a.href = url; a.download = 'garten-4k.jpg'; a.click(); } }), i.lastChild); }
  // ---------- Takt ----------
  // Ein einziger Takt für alles. Er läuft nur, solange der Garten zu sehen ist.
  let letzt = 0, malen = 0, mess = [], minute = 0, aktiv = true, laeuft = 0, zaehler = 0, takte = [], schritt = 1, oeffnung = 0, pflanzenDa = 0; const an = () => { if (!laeuft && aktiv && !document.hidden) { letzt = malen = 0; laeuft = requestAnimationFrame(takt); } }, aus = () => { cancelAnimationFrame(laeuft); laeuft = 0; };
  // Einmal je Minute: Tageslicht nachführen und nach Mitternacht die neue Feder auslegen.
  function minutenTakt() { const n = nacht() > .5; neu = true; uhrNacht = nachUhr(); feiertag = fest(); if (bereit && n !== nacht() > .5) werk(); /* Knopf zeigt sonst noch den Tag */ if (bereit && !MINI && federTag !== tag()) legeFeder(); }
  function legeFeder() { federTag = tag(); feder = MINI || S.federn.includes(federTag) ? null : federOrt(); if (feder) FEDER(); /* schon jetzt malen, nicht erst beim Erscheinen */ }
  function pruefe(ms) { mess.push(ms); if (mess.length < 24) return; const m = mess.sort((a, b) => a - b)[12]; mess = []; if (m > 45 && maler.art === 'gl' && !location.hash.includes('gl')) { merk(new Date().toDateString()); return aufFlach(); } /* nachgeahmte Grafikkarte, die sich nicht zu erkennen gibt */ if (m > 45 && dpr > 1.5 && !MINI) { stufe = dpr > 2 ? 2 : 1.5; groesse(); } }
  // In Ruhe reichen 60 Bilder je Sekunde (Vorschau 30), auch wenn der Bildschirm 120 kann. Gleichmäßig jedes n-te Bild, nie abwechselnd.
  function abzaehlen(t) { if (letztT) takte.push(t - letztT); letztT = t; if (takte.length === 20) { const m = takte.sort((a, b) => a - b)[10]; takte = []; schritt = Math.max(1, Math.floor((MINI ? 34 : 17.5) / m)); } const n = finger.size || ziel || schwung || !gezeigt ? 1 : schritt; return ++zaehler % n === 0; } let letztT = 0;
  function takt(t) {
    laeuft = requestAnimationFrame(takt); if (!B || !abzaehlen(t)) return; if (malen && zeit > 4 && t - malen < 1000) pruefe(t - malen); malen = t; const dt = letzt ? Math.min(.1, (t - letzt) / 1000) : 0; letzt = t; if (t - minute > 60000) { minute = t; minutenTakt(); } if (RUHIG && gezeigt && !neu && !ziel && !finger.size && !teilchen.length && !tour && !fisch && !blasen && zeit > 3) { zeit += dt; /* nichts zu malen, aber die Zeit vergeht: Garfield wird wieder hungrig */ return; } zeit += dt; bewege(dt);
    if (ziel) { ziel.t0 ??= t; const q = klemm((t - ziel.t0) / ziel.d, 0, 1), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; cam.u = ziel.a.u + (ziel.b.u - ziel.a.u) * e; cam.v = ziel.a.v + (ziel.b.v - ziel.a.v) * e; cam.z = ziel.a.z * Math.pow(ziel.b.z / ziel.a.z, e); if (q >= 1) ziel = null; grenzen(); }
    else if (schwung && !finger.size) { const weg = 269 * (1 - Math.exp(-dt * 1000 / 269)); cam.u -= schwung.x * weg / cam.z; cam.v -= schwung.y * weg / cam.z; const r = Math.exp(-dt * 1000 / 269); schwung.x *= r; schwung.y *= r; if (Math.hypot(schwung.x, schwung.y) < .012) schwung = null; grenzen(); }
    if (tour && t > tour.n) tour.los(); if (fisch && zeit - fisch.t > 1.1) fisch = null; neu = false; bild(); if (blasen) stelleBlase();
    if (!gezeigt) oeffne(t);
  }
  // Die App färbt die Statusleiste passend zum Garten und muss dafür wissen, wie dunkel er gerade ist.
  let licht = -1; const meldeLicht = () => { const n = nacht(); if (aktiv && n !== licht) melde({ typ: 'licht', nacht: licht = n }); };
  function bild() { if (maler.verloren) return; meldeLicht(); zeichne(maler, { u: cam.u, v: cam.v, z: cam.z * dpr }, cv.width, cv.height, !gezeigt); if (maler.rest) neu = true; }
  // Der Garten erscheint erst, wenn alles Sichtbare da ist. Zuerst zählen Pflanzen, Häuser und Tiere. Auf den feinen Boden wartet er höchstens eine halbe Sekunde, der wird sonst sanft schärfer.
  function oeffne(t) { if (!bilder.karte?.da || !bereit) return; oeffnung ||= t; if (fehlend && t - oeffnung < 4000) return; pflanzenDa ||= t; if ((offeneKacheln || maler.rest) && t - pflanzenDa < 500) return; gezeigt = true; $('laden').style.opacity = 0; neu = true; if (MINI) setTimeout(vorab, 2500); }
  // Die Vorschau auf der Startseite holt schon den Boden, den der große Garten beim Öffnen zeigt.
  function vorab() { const b = Math.min(screen.width, 700), z = Math.max(screen.width / W, screen.height / H, 34 * b / 390), x0 = Math.floor((u(0) - screen.width / 2 / z) * KP / KG), x1 = (u(0) + screen.width / 2 / z) * KP / KG, y0 = Math.floor((v(-.8) - screen.height / 2 / z) * KP / KG), y1 = (v(-.8) + screen.height / 2 / z) * KP / KG; for (let j = Math.max(0, y0); j < Math.min(y1, KH / KG); j++) for (let i = Math.max(0, x0); i < Math.min(x1, KW / KG); i++) { const q = new Image(); q.fetchPriority = 'low'; q.src = pfad('k' + i + '_' + j); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ac?.suspend?.(); return aus(); } an(); warteAufs(); if (maler.verloren) maler.beiVerlust(); });
  // Die App meldet, ob der Garten gerade zu sehen ist. Beim Weggehen endet, was nur für diesen Besuch galt.
  window.setzeAktiv = (ja) => { if (aktiv === ja) return; aktiv = ja; if (ja) { licht = -1; if (innerWidth && innerHeight && (innerWidth !== B || innerHeight !== HH)) groesse(); minutenTakt(); if (bereit) werk(); warteAufs(); return an(); } aus(); ac?.suspend?.(); finger.clear(); schwung = ziel = tour = null; nachtHand = null; ton = false; if ($('brief').classList.contains('an')) briefZu(); if (blasen) { blasen.e.remove(); blasen = null; } if (vorschau) { vorschau = false; baue(); banner(); } };
  // Nimmt iOS die Grafikkarte weg und gibt sie nicht zurück, geht es mit Canvas 2D weiter.
  maler.beiVerlust = () => setTimeout(() => { if (maler.verloren && !document.hidden) aufFlach(); }, 3000); maler.beiRueckkehr = () => { gezeigt = false; oeffnung = pflanzenDa = 0; neu = true; };
  // Hängt das Netz, sagt es der Garten der App, die dann den abgelegten zeigt. Die Uhr läuft nur, solange er zu sehen ist.
  let wartet = 0; function warteAufs() { clearTimeout(wartet); if (!gezeigt && !window.BILDER) wartet = setTimeout(() => { if (!gezeigt && aktiv && !document.hidden) melde({ typ: 'haengt' }); }, 12000); }
  let bereit = false;
  window.setzeStand = (n) => { const alt = anzahl(), altMin = S.minuten, erst = !bereit; S = { ...S, ...n }; bereit = true; for (const k of ['oben', 'links', 'rechts']) document.documentElement.style.setProperty('--' + k, (Number(S[k]) || 0) + 'px'); if (!erst && !vorschau && anzahl() > alt) { neuVon = RUHIG ? 1e9 : alt; neuSeit = zeit + .4; neuAb = Math.min(.35, 4 / (anzahl() - alt)); } legeFeder(); baue(); banner(); werk(); const g = katzen.find((k) => k.f === 'garfield'); if (g && !MINI && !vorschau && !RUHIG && !S.laeuft && (erst ? Date.now() - new Date(S.daten?.at?.(-1) ?? 0) < 15 * 60000 : S.minuten > altMin)) { g.freude = zeit + 2.5; g.bis = Math.max(g.bis, zeit + 14); if (erst) g.tunAb = zeit + 9; } /* gerade gelernt: Garfield rechnet mit einem Snack */ if (erst || (!vorschau && anzahl() > alt)) { const p = P.plaetze[Math.max(0, anzahl() - 1)]; if (erst) { cam.z = MINI ? Math.max(minZ(), 30) : zo(34); cam.u = u(0); cam.v = v(MINI ? -2.6 : -.8); grenzen(); } else flug(p[1], p[2], zo(60)); } };
  addEventListener('message', (e) => { if (e.origin !== location.origin || e.source !== parent) return; try { const n = JSON.parse(e.data); if (n.stand) window.setzeStand(n.stand); if ('aktiv' in n) window.setzeAktiv(!!n.aktiv); } catch { /* fremde Nachricht */ } });
  // Beim Drehen gleich neu malen, sonst blitzt eine leere Fläche auf.
  addEventListener('resize', () => { if (!innerWidth || !innerHeight) return; /* versteckter Tab */ if (innerWidth !== B) { finger.clear(); abstand = 0; ab = schwung = null; } /* gedreht: gemerkte Fingerorte gelten nicht mehr */ groesse(); if (gezeigt) bild(); }); groesse(); an(); window.__garten = { cam, sprueche: SPRUECHE, zieh, tue, wechsle, fuettere, happen: () => happen, wechselnd: () => katzen.some((k) => k.folge), dinge: () => dinge, katzen: () => katzen, schaerfe: () => dpr, steht: () => !ziel, tauben: () => tauben, tipp, foto, S: () => S, bild: (x, y, z = 0) => [(u(x) - cam.u) * cam.z + B / 2, (v(y, z) - cam.v) * cam.z + HH / 2], vor: () => { vorschau = true; baue(); }, nacht: (n) => { nachtHand = n; }, flug, maler: () => maler, gezeigt: () => gezeigt, laeuft: () => !!laeuft, pixel: (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; bild(); const x = c.getContext('2d'); x.drawImage(cv, 0, 0, b, h); return x.getImageData(0, 0, b, h).data; }, zeitpunkt: () => zeit, vorlauf: (s) => { for (let i = 0; i < s * 20; i++) { zeit += .05; bewege(.05); } }, feder: () => feder };
  lade('karte', () => { $('laden').innerHTML = '<b>Der Garten lädt nicht. Bitte prüfe das Internet.</b>'; }); melde({ typ: 'da' }); warteAufs(); if (parent === window && !window.ReactNativeWebView) window.setzeStand({});
})();
