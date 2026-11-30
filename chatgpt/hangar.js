// HANDOFF 2026-11-30 ChatGPT -> Claude: chatgpt/hangar.js; quarter-turn part facing and art; no interface changes.
/* DRIFT hangar — plain Canvas 2D, no assets or dependencies.
 * renderHangar(canvas, design, PARTS, HULLS, opts) -> { stop() }
 * Read-only snapshot: call again after a design/options change. A new call on
 * the same canvas stops its predecessor. stop() releases listeners/observers.
 * x points toward the nose; all model coordinates are tiles (1 tile = 4 m).
 * Part o = 0..3 clockwise quarter turns (screen/grid y grows down).
 * Missing or invalid o is treated as 0 for backwards compatibility.
 * Only occupied tiles have geometry. Display heights are artistic, not stats.
 * Canvas CSS size belongs to the caller; backing resolution is capped at 480.
 * Drag to turn. opts.spin defaults to false for reduced-motion users; an
 * explicit true overrides that preference. No game globals are read.
 */
(function (root) {
  'use strict';
  const active = new WeakMap();
  const external = new Set(['drive', 'rcs', 'solar', 'lgun', 'hgun', 'missile', 'spinal', 'bomb']);
  const helmPods = new Set(['helmS', 'helmM', 'helmL']);
  const steel = [65, 82, 97], cyan = [78, 207, 221], amber = [237, 170, 74];
  const canopy = [101, 72, 149], glass = [144, 112, 190], seatLight = [220, 201, 255];
  const kinds = {
    crew: [0.58, [99, 137, 157]], prop: [0.75, [86, 122, 139]],
    power: [0.65, [150, 124, 73]], weap: [0.60, [118, 128, 140]],
    def: [0.28, steel], ew: [0.80, [106, 148, 153]], ind: [0.48, [121, 111, 91]]
  };

  function renderHangar(canvas, design, PARTS, HULLS, opts = {}) {
    if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('Hangar needs a canvas.');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is unavailable.');
    const hull = HULLS && design && HULLS[design.hull];
    if (!hull || !Number.isInteger(hull.w) || !Number.isInteger(hull.h) ||
        hull.w < 1 || hull.h < 1 || hull.w * hull.h > 100000 || !Array.isArray(design.parts)) {
      throw new TypeError('Hangar needs a known hull and a parts array.');
    }
    if (active.has(canvas)) active.get(canvas).stop();
    const doc = canvas.ownerDocument, win = doc.defaultView;
    const hidden = opts.showHidden === true;
    const spin = opts.spin === undefined ? !win.matchMedia('(prefers-reduced-motion: reduce)').matches : !!opts.spin;
    const speed = Number.isFinite(opts.speed) ? opts.speed : 0.3;
    const faces = [], cells = new Map(), placed = [];
    let xmin = hull.w, ymin = hull.h, xmax = 0, ymax = 0;

    // Reject malformed placements; first valid part wins any overlap. Never
    // change design, part definitions, firing groups, or gameplay state.
    for (const p of design.parts) {
      const d = p && PARTS && PARTS[p.t];
      if (!d || !Number.isInteger(p.x) || !Number.isInteger(p.y) ||
          !Number.isInteger(d.w) || !Number.isInteger(d.h) || d.w < 1 || d.h < 1) continue;
      const o = Number.isInteger(p.o) && p.o >= 0 && p.o <= 3 ? p.o : 0;
      const w = o % 2 ? d.h : d.w, h = o % 2 ? d.w : d.h;
      if (p.x < 0 || p.y < 0 || p.x + w > hull.w || p.y + h > hull.h) continue;
      let overlap = false;
      for (let y = p.y; y < p.y + h; y++) for (let x = p.x; x < p.x + w; x++) {
        if (cells.has(y * hull.w + x)) overlap = true;
      }
      if (overlap) continue;
      placed.push({ t: p.t, x: p.x, y: p.y, w, h, o, artW: d.w, artH: d.h,
        kind: d.k, seats: d.seats, retired: d.retired });
      for (let y = p.y; y < p.y + h; y++) for (let x = p.x; x < p.x + w; x++) {
        cells.set(y * hull.w + x, { x, y });
      }
      xmin = Math.min(xmin, p.x); ymin = Math.min(ymin, p.y);
      xmax = Math.max(xmax, p.x + w); ymax = Math.max(ymax, p.y + h);
    }
    const cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2;
    let radius = 1;
    // Draw every component in its original local coordinates, then rotate
    // all of its vertices AND normals about the footprint centre. Hull
    // plating is already in rotated world cells and does not use this.
    let artPart = null;
    function face(points, normal, color, glow) {
      if (artPart && artPart.o) {
        const { x, y, artW, artH, o } = artPart;
        points = points.map(([px, py, pz]) => {
          const u = px - x, v = py - y;
          if (o === 1) return [x + artH - v, y + u, pz];
          if (o === 2) return [x + artW - u, y + artH - v, pz];
          return [x + v, y + artW - u, pz];
        });
        const [nx, ny, nz] = normal;
        normal = o === 1 ? [-ny, nx, nz] : o === 2 ? [-nx, -ny, nz] : [ny, -nx, nz];
      }
      const v = points.map(p => [p[0] - cx, p[1] - cy, p[2]]);
      const center = [0, 0, 0];
      for (const p of v) {
        for (let i = 0; i < 3; i++) center[i] += p[i] / v.length;
        radius = Math.max(radius, Math.hypot(...p));
      }
      faces.push({ v, normal, color, glow, center, depth: 0, shade: 1 });
    }
    function box(x, y, z, w, h, height, color, glow = false, sides = [true, true, true, true], seam = [0, 0, 0, 0]) {
      const X = x + w, Y = y + h, Z = z + height;
      // Thin inset edges form panel seams without adding faces. Only hull
      // tiles supply insets; decorative part geometry keeps its full footprint.
      const left = x + seam[0], right = X - seam[1];
      const back = y + seam[2], front = Y - seam[3];
      face([[left,back,Z],[right,back,Z],[right,front,Z],[left,front,Z]], [0,0,1], color, glow);
      if (sides[0]) face([[x,y,z],[x,Y,z],[x,Y,Z],[x,y,Z]], [-1,0,0], color, glow);
      if (sides[1]) face([[X,Y,z],[X,y,z],[X,y,Z],[X,Y,Z]], [1,0,0], color, glow);
      if (sides[2]) face([[X,y,z],[x,y,z],[x,y,Z],[X,y,Z]], [0,-1,0], color, glow);
      if (sides[3]) face([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]], [0,1,0], color, glow);
    }
    function occupied(x, y) {
      return x >= 0 && y >= 0 && x < hull.w && y < hull.h && cells.has(y * hull.w + x);
    }
    for (const { x, y } of cells.values()) {
      // Identical tile plating for every concealed type; even multi-tile
      // internals do not reveal equipment boundaries, height or category.
      box(x, y, 0, 1, 1, 0.24, steel, false,
        [!occupied(x-1,y), !occupied(x+1,y), !occupied(x,y-1), !occupied(x,y+1)],
        [x % 4 === 0 ? .025 : 0, x % 4 === 3 ? .025 : 0,
         y % 4 === 0 ? .025 : 0, y % 4 === 3 ? .025 : 0]);
    }
    for (const p of placed) {
      const { t, x, y, artW: w, artH: h } = p;
      if (p.retired || (!hidden && !external.has(t))) continue;
      const b = (dx, dy, z, bw, bh, bz, col, glow) => box(x+dx, y+dy, z, bw, bh, bz, col, glow);
      artPart = p;
      try {
        if (helmPods.has(t)) drawHelmPod({ x, y, w, h, seats: p.seats }, b);
        else drawPart(t, b, w, h, p.kind);
      } finally {
        artPart = null;
      }
    }

    function drawHelmPod({ x, y, w, h, seats }, b) {
      const segments = 8;
      const centerX = x + w / 2, centerY = y + h / 2;
      const ring = (z, scale) => Array.from({ length: segments }, (_, i) => {
        const angle = (i + .5) * 2 * Math.PI / segments;
        return [centerX + Math.cos(angle) * w * scale, centerY + Math.sin(angle) * h * scale, z];
      });
      const tiers = [ring(.24, .45), ring(.35, .45), ring(.42, .45), ring(.70, .36), ring(.85, .23)];
      const colors = [steel, amber, canopy, glass];
      for (let tier = 0; tier < colors.length; tier++) {
        const lower = tiers[tier], upper = tiers[tier + 1];
        for (let i = 0; i < segments; i++) {
          const j = (i + 1) % segments;
          const a = lower[i], edge = lower[j], rise = upper[i];
          const dx = edge[0] - a[0], dy = edge[1] - a[1], dz = rise[2] - a[2];
          const normal = [dy * dz, -dx * dz, dx * (rise[1] - a[1]) - dy * (rise[0] - a[0])];
          const length = Math.hypot(...normal);
          face([a, edge, upper[j], rise], normal.map(n => n / length), colors[tier], tier === 1);
        }
      }
      face(tiers[tiers.length - 1], [0, 0, 1], glass, false);
      // Seat lights are baked into the canopy. Crew assignments stay private.
      const rows = seats === 4 ? 2 : 1;
      const columns = seats === 1 ? 1 : 2;
      if (seats === 1 || seats === 2 || seats === 4) {
        for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
          const sx = w * (.5 + (col - (columns - 1) / 2) * .17);
          const sy = h * (.5 + (row - (rows - 1) / 2) * .19);
          b(sx - w*.045, sy - h*.045, .85, w*.09, h*.09, .025, seatLight, true);
        }
      }
    }

    // All type-specific geometry is baked here. b emits a box in part-local
    // tile coordinates; a future component renderer can reuse the same emitter.
    // Concealment is checked before entry, so hidden types cannot leak details.
    function drawPart(t, b, w, h, kind) {
      if (t === 'drive') {
        b(.08,.08,.24,w-.16,h-.16,.72,steel);
        b(-.09,.23,.38,.18,h-.46,.38,cyan,true);
        b(.25,.20,.96,w-.40,h-.40,.06,amber);
      } else if (t === 'rcs') {
        b(.17,.17,.24,w-.34,h-.34,.25,steel);
        b(.05,.35,.28,.16,.3,.15,cyan,true);
        b(.35,.05,.28,.3,.16,.15,cyan,true);
      } else if (t === 'solar') {
        b(.06,.06,.24,w-.12,h-.12,.08,[40,102,143]);
        b(.12,h/2-.035,.32,w-.24,.07,.02,cyan);
        b(w/2-.035,.12,.32,.07,h-.24,.02,cyan);
      } else if (t === 'lgun' || t === 'hgun') {
        // Three stepped blocks form a chunky turret dome. Barrel faces +x.
        b(w*.13,h*.13,.24,w*.74,h*.74,.25,steel);
        b(w*.23,h*.23,.49,w*.54,h*.54,.25,[114,130,143]);
        b(w*.33,h*.33,.74,w*.34,h*.34,.12,steel);
        b(w*.52,h*.44,.57,w*.60,h*.12,.13,amber);
      } else if (t === 'spinal') {
        b(.06,.13,.24,w-.12,h-.26,.28,steel);
        b(.2,.22,.52,w-.1,.22,.22,[117,139,153]);
        b(.2,h-.44,.52,w-.1,.22,.22,[117,139,153]);
        b(.25,h/2-.06,.53,w-.3,.12,.05,cyan,true);
      } else if (t === 'missile' || t === 'bomb') {
        b(.1,.1,.24,w-.2,h-.2,.46,steel);
        const count = t === 'bomb' ? 2 : 3;
        for (let i=0; i<count; i++) b(w*.25,.18+i*(h-.36)/count,.70,w*.5,(h-.36)/count*.55,.05,amber);
      } else {
        const spec = kinds[kind] || kinds.def;
        b(.08,.08,.24,w-.16,h-.16,t === 'armour' ? .06 : spec[0],spec[1]);
        if (t !== 'armour' && t !== 'frame') b(.18,.18,.24+spec[0],Math.max(.12,w-.36),.08,.025,cyan);
      }
    }

    let angle = -.55, raf = 0, last = 0, stopped = false, pointer = null, previousX = 0;
    const oldTouch = canvas.style.touchAction, oldRendering = canvas.style.imageRendering;
    canvas.style.touchAction = 'pan-y'; canvas.style.imageRendering = 'pixelated';
    const elevation = .62, se = Math.sin(elevation), ce = Math.cos(elevation);
    let width = 0, height = 0;
    function draw() {
      if (stopped) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const factor = Math.min(1, 480 / Math.max(rect.width, rect.height));
      const nw = Math.max(1, Math.round(rect.width * factor)), nh = Math.max(1, Math.round(rect.height * factor));
      if (width !== nw || height !== nh) { canvas.width = width = nw; canvas.height = height = nh; }
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = typeof opts.bg === 'string' ? opts.bg : '#05070a';
      ctx.fillRect(0,0,width,height);
      const scale = Math.min(width*.42, height*.40) / radius;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      function project(v) {
        const rx = v[0]*ca-v[1]*sa, ry = v[0]*sa+v[1]*ca;
        return [width/2+rx*scale, height*.50+(ry*se-v[2]*ce)*scale];
      }
      // A quiet fixed dock grid gives the rotation a stationary reference.
      ctx.strokeStyle = '#12232d'; ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(width/2+i*width/9,height*.74);
        ctx.lineTo(width/2+i*width/5,height); ctx.stroke();
      }
      for (const f of [.76,.82,.91]) { ctx.beginPath(); ctx.moveTo(0,height*f); ctx.lineTo(width,height*f); ctx.stroke(); }
      const visible = [];
      for (const f of faces) {
        const n = f.normal, nx = n[0]*ca-n[1]*sa, ny = n[0]*sa+n[1]*ca;
        const facing = ny*ce+n[2]*se;
        if (facing <= 0) continue;
        const c = f.center;
        f.depth = (c[0]*sa+c[1]*ca)*ce+c[2]*se;
        f.shade = f.glow ? 1 : Math.max(.35, Math.min(1.35,.68-nx*.24-ny*.32+n[2]*.28+(1-facing)*.15));
        visible.push(f);
      }
      visible.sort((a,b) => a.depth-b.depth);
      for (const f of visible) {
        ctx.beginPath();
        f.v.forEach((v,i) => { const p=project(v); if(i) ctx.lineTo(p[0],p[1]); else ctx.moveTo(p[0],p[1]); });
        ctx.closePath();
        ctx.fillStyle = 'rgb('+f.color.map(c=>Math.min(255,Math.round(c*f.shade))).join(',')+')';
        ctx.fill();
        // Subtle edge light, no costly per-face blur or shadow passes.
        ctx.strokeStyle = f.glow ? 'rgba(155,246,255,.6)' : 'rgba(130,190,205,.12)';
        ctx.lineWidth = .45; ctx.stroke();
      }
      ctx.fillStyle = '#78929e'; ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      if (!cells.size) ctx.fillText('EMPTY HULL',width/2,height/2);
      ctx.fillText(cells.size ? ((xmax-xmin)*4)+' × '+((ymax-ymin)*4)+' m · DRAG TO TURN' : 'Place parts to build a ship',width/2,height-12);
    }
    function tick(now) {
      raf = 0;
      if (stopped || doc.hidden) return;
      // Limit expensive redraws to 30fps; rotation uses elapsed time.
      if (!last || now-last >= 1000/30) {
        if (last && pointer === null) angle = (angle + speed * Math.min((now-last)/1000,.1)) % (Math.PI*2);
        draw(); last = now;
      }
      schedule();
    }
    function schedule() { if (!stopped && spin && speed !== 0 && !doc.hidden && !raf) raf = win.requestAnimationFrame(tick); }
    function down(e) {
      if (pointer !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      pointer = e.pointerId; previousX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (e.pointerId !== pointer) return;
      angle += (e.clientX-previousX)*.012; previousX=e.clientX; draw();
    }
    function up(e) {
      if (e.pointerId !== pointer) return;
      pointer=null;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      last=0;
    }
    function visibility() { win.cancelAnimationFrame(raf); raf=0; last=0; if (!doc.hidden) { draw(); schedule(); } }
    canvas.addEventListener('pointerdown',down); canvas.addEventListener('pointermove',move);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,up);
    doc.addEventListener('visibilitychange',visibility);
    const observer = win.ResizeObserver ? new win.ResizeObserver(draw) : null;
    if (observer) observer.observe(canvas); else win.addEventListener('resize',draw);
    const api = { stop() {
      if (stopped) return;
      stopped=true; win.cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown',down); canvas.removeEventListener('pointermove',move);
      for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.removeEventListener(name,up);
      if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      doc.removeEventListener('visibilitychange',visibility);
      if (observer) observer.disconnect(); else win.removeEventListener('resize',draw);
      canvas.style.touchAction=oldTouch; canvas.style.imageRendering=oldRendering;
      if (active.get(canvas) === api) active.delete(canvas);
    } };
    active.set(canvas,api); draw(); schedule(); return api;
  }
  root.renderHangar = renderHangar;
})(globalThis);
