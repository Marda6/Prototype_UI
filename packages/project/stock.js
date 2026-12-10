/* Stock: one window that makes the workpiece — CAM-2464 (the Smart Stock Window extension, ENCY NB, redrawn with
   Core's rules; a look-only mockup: sizes, the warehouse and the rules are mock data, the developers' code does the real
   work). Opened from the inspector's Workpiece tab (the square button next to the Workpiece row).
   - the first row picks what the stock is — grouped: Round the part (Box, Bar, Plate, Casting), Your rules, Fixed size
     (Box, Bar, Tube of a fixed size), Taken (From your warehouse, Previous operation's stock / result); under it only
     the rows of that kind; Part and Stock sizes at the bottom, then Save ▾ · Cancel · OK pinned to the window's foot —
     the window keeps its height, so the buttons never move
   - live editing: one session while the window is open — every change shows in the 3D view at once, OK keeps it,
     Cancel brings back what was there. The stock's sizes stand in the view as chips: drag or wheel one to change it;
     where the part is anchored, a chip per axis says to which side — a click moves it low → center → high
   - the warehouse (ENCY Clouds' Assets, smartstock.warehouse): a side panel from the head's button — search, All /
     Boxes / Bars / Rules / Fits, sort by Size / Last used; hover shows a piece in the view, a click takes it; a piece
     that fits shows as one offer above the buttons for a new stock
   - rules (smartstock.rules): Save ▾ → Rule from these values keeps how a stock round the part is made; they are
     listed under Your rules and in the warehouse panel
   - units follow the project (?units=in — an inch project): values kept in mm, fields and standard rows in inches */
(function(){
  var INSP = window.ENCY_INSP, MENU = window.ENCY_MENU, VIEW = window.ENCY_VIEW;
  var hint = document.getElementById('hintPanel'), tree = document.getElementById('tree');
  if(!INSP || !MENU || !hint || !tree) return;
  var vp = hint.parentElement, A = INSP.A;

  var X = '<svg viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>';
  /* ---------- the window's pictograms: one language for all — the outline is the stock, the filled shape (.p) is the
     part, one extra stroke says the parameter (the gap of an offset, the steps of standard sizes, the arrow of a
     thickness). 16 × 16, stroke 1.25, round ends, the text's colour; a dashed outline (.d) — a frame of reference ---------- */
  var GL = {
    box:'<rect x="2.5" y="3.5" width="11" height="9" rx="1"/><rect class="p" x="5" y="6" width="6" height="4"/>',
    bar:'<circle cx="8" cy="8" r="5.5"/><rect class="p" x="5.5" y="6.5" width="5" height="3"/>',
    plate:'<rect x="1.5" y="5.5" width="13" height="5" rx="1"/><rect class="p" x="5" y="7" width="6" height="2"/>',
    cast:'<rect x="2.5" y="3.5" width="11" height="9" rx="3.5"/><rect class="p" x="5" y="6" width="6" height="4"/>',
    fbox:'<rect x="2.5" y="6.5" width="11" height="7" rx="1"/><path d="M2.5 2.5v2.5M13.5 2.5v2.5M2.5 3.75h11"/>',
    fbar:'<circle cx="8" cy="8" r="5.5"/><path d="M5 8h6M5 6.75v2.5M11 6.75v2.5"/>',
    ftube:'<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.25"/>',
    // the warehouse: stock kept in a stack — two pieces below, one on them (reads at 16px; a rack did not)
    wh:'<rect x="2" y="8.5" width="5.5" height="5" rx=".75"/><rect x="8.5" y="8.5" width="5.5" height="5" rx=".75"/><rect x="5.25" y="2.5" width="5.5" height="5" rx=".75"/>',
    pstock:'<path d="M1.5 8h5M3.5 6l-2 2 2 2"/><rect x="8.5" y="4.5" width="6" height="7" rx="1"/>',
    presult:'<path d="M1.5 8h5M3.5 6l-2 2 2 2"/><path d="M8.5 11.5v-7h3V8h3v3.5z"/>',
    // the rows
    offs:'<rect class="d" x="2.5" y="2.5" width="11" height="11" rx="1"/><rect class="p" x="6" y="6" width="4" height="4"/><path d="M2.5 8H6"/>',
    size:'<path d="M2.5 13.5h3v-3h3v-3h3v-3h2"/>',
    xy:'<rect x="2.5" y="7.5" width="11" height="6" rx="1"/><path d="M2.5 4h11M4.5 2.5L2.5 4l2 1.5M11.5 2.5l2 1.5-2 1.5"/>',
    thick:'<path d="M2.5 3.5h11M2.5 12.5h11M8 5.5v5M6.5 7L8 5.5 9.5 7M6.5 9L8 10.5 9.5 9"/>',
    orient:'<rect class="d" x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M8 3.5l4.5 4.5L8 12.5 3.5 8z"/>',
    pos:'<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><rect class="p" x="4.5" y="8.5" width="4" height="3"/>',
    part:'<rect class="p s" x="3.5" y="5" width="9" height="6" rx=".5"/>',
    // the result's pair: Part — the filled shape, Stock — the outline alone
    stock:'<rect x="2.5" y="3.5" width="11" height="9" rx="1"/>',
    // the kind row's own: kinds side by side — a block and a bar
    kind:'<rect x="2" y="4.5" width="6" height="7" rx=".75"/><circle cx="11.25" cy="8" r="2.75"/>',
    // a fixed size: the piece and its two dimension lines
    dims:'<rect x="6" y="2.5" width="7.5" height="7.5" rx=".75"/><path d="M6 12.5v2M13.5 12.5v2M6 13.5h7.5M1.5 2.5h2M1.5 10h2M2.5 2.5V10"/>',
    // the offset of a pressed side: the side, the gap measured, the part
    gap:'<path d="M2.5 2.5v11M4.5 6.75v2.5M8 6.75v2.5M4.5 8H8"/><rect class="p" x="10" y="4.5" width="3.5" height="7"/>',
    rule:'<path d="M4.5 2.5h7v11L8 11l-3.5 2.5z"/>'
  };
  function gl(k){ return '<svg class="stk-gl" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">' + (GL[k] || '') + '</svg>'; }
  // a row's pictogram by what it sets (TIPS' keys)
  // one sign per parameter — a kind's sign shows only in the Stock field and the menu
  var ROW_GL = {kind:'kind', offs:'offs', radial:'offs', side:'offs', all:'offs', saw:'offs', poff:'offs', cast:'offs',
    foff:'gap', sz:'size', xysz:'xy', thick:'thick', orient:'orient', pos:'pos', fsize:'dims', item:'dims'};
  // the inspector row's button: the stock round the part; the head's: the warehouse (inline: stroke in the text's colour)
  var ICON = gl('stock'), WH = gl('wh');
  var SEARCH = '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><circle cx="9" cy="9" r="4.2" stroke-opacity=".56"/><path d="M12.2 12.2l3.3 3.3" stroke-opacity=".56"/></svg>';
  var REFRESH = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.8 8A4.8 4.8 0 1 1 11.4 4.6"/><path d="M11.6 2.2v2.6H9"/></svg>';
  var ARR = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5v-7M3.5 5L6 2.5 8.5 5"/></svg>';
  function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function clamp(x, a, b){ return Math.max(a, Math.min(b, x)); }
  function load(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(x){ return null; } }
  function keep(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(x){} }
  function copy(o){ return JSON.parse(JSON.stringify(o)); }

  /* ---------- units: the project's. Kept in mm; shown in mm or inches ---------- */
  var INCH = /[?&]units=in\b/.test(location.search);
  var U = INCH ? 'in' : 'mm', K = INCH ? 25.4 : 1;
  function trim(v, d){ var s = v.toFixed(d); return s.indexOf('.') < 0 ? s : s.replace(/0+$/, '').replace(/\.$/, ''); }
  function show(mm){ return trim(mm / K, INCH ? 3 : 2).replace(/^-/, '−'); }          // a field's value
  function parse(s){ var v = parseFloat(String(s).replace('−', '-').replace(',', '.')); return isFinite(v) ? v * K : null; }
  // inches as a fraction where it is one (plates: 5/8"), else decimals
  function frac(mm){
    var v = mm / 25.4, n = Math.round(v * 16);
    if(Math.abs(v * 16 - n) > 1e-3) return show(mm) + '"';
    var w = Math.floor(n / 16), r = n % 16, d = 16;
    if(!r) return w + '"';
    while(r % 2 === 0){ r /= 2; d /= 2; }
    return (w ? w + ' ' : '') + r + '/' + d + '"';
  }
  function thick(mm){ return INCH ? frac(mm) : show(mm) + ' mm'; }
  function size3(a, b, c){ return [a, b, c].map(show).join(' × ') + ' ' + U; }
  function ui(n){ return n * 25.4; }

  /* ---------- standard rows (mm; the inch rows for an inch project) ---------- */
  var STD = INCH ? {
    box:[0.25, 0.375, 0.5, 0.625, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 10, 12].map(ui),
    bar:[0.5, 0.625, 0.75, 0.875, 1, 1.125, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10].map(ui),
    plate:[0.125, 0.1875, 0.25, 0.3125, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4].map(ui),
    steps:[0.01, 0.05, 0.1, 0.25, 0.5, 1].map(ui)
  } : {
    box:[3, 4, 5, 6, 8, 10, 12, 15, 16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 63, 65, 70, 75, 80, 90, 100, 110, 120, 125, 130, 140, 150, 160, 180, 200, 220, 250, 280, 300],
    bar:[10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 32, 35, 36, 38, 40, 42, 45, 48, 50, 55, 60, 63, 65, 70, 75, 80, 85, 90, 95, 100, 110, 120, 125, 130, 140, 150, 160, 180, 200, 220, 250],
    plate:[3, 4, 5, 6, 8, 10, 12, 15, 16, 20, 25, 30, 32, 35, 40, 45, 50, 60, 70, 80, 90, 100],
    steps:[0.1, 0.5, 1, 5, 10]
  };
  function stepTxt(mm){ return INCH ? (Math.abs(mm - 6.35) < 1e-6 ? '1/4"' : Math.abs(mm - 12.7) < 1e-6 ? '1/2"' : show(mm) + '"') : show(mm) + ' mm'; }
  // a size: exact, up to a step, or the next standard one (past the row — up to the row's own step)
  function rnd(v, sz, row){
    if(sz === 'exact') return v;
    if(sz === 'std'){ for(var i = 0; i < row.length; i++) if(row[i] >= v - 1e-6) return row[i]; return Math.ceil(v / (10 * K)) * 10 * K; }
    var s = +sz; return Math.ceil(v / s - 1e-6) * s;
  }

  /* ---------- the part: the view's boss (tpedit.js) — its outline in XY and its height ---------- */
  var PG = VIEW ? VIEW.G : {Lh:24, R0:20, H:30};
  var PX = PG.Lh + PG.R0, PY = PG.R0, PH = PG.H;
  var PART = {x0:-PX, x1:PX, y0:-PY, y1:PY, z0:0, z1:PH, w:2 * PX, d:2 * PY, h:PH};
  function outline(){
    var o = [], N = 96, L = VIEW ? VIEW.stadiumLen(PG.R0) : 1;
    for(var i = 0; i < N; i++){ var q = VIEW ? VIEW.stadiumAt(L * i / N, PG.R0) : {x:0, y:0}; o.push([q.x, q.y]); }
    return o;
  }
  // Smallest box: the turn round Z that makes the part's box in XY the smallest — 0…89° by 1°, then by 0.1°; a gain
  // under 0.5 % keeps it along X/Y
  var turnCache = null;
  function smallest(){
    if(turnCache) return turnCache;
    var o = outline();
    function area(a){
      var c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      o.forEach(function(p){ var x = c * p[0] + s * p[1], y = -s * p[0] + c * p[1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      return {a:a, s:(x1 - x0) * (y1 - y0), x0:x0, x1:x1, y0:y0, y1:y1};
    }
    var best = area(0), base = best.s;
    for(var a = 1; a < 90; a++){ var r = area(a); if(r.s < best.s) best = r; }
    for(var f = best.a - 1; f <= best.a + 1; f += 0.1){ var q = area(f); if(q.s < best.s) best = q; }
    if(best.s > base * 0.995) best = area(0);
    return (turnCache = best);
  }

  /* ---------- the stock's state: one sub-state per kind, so switching kinds keeps what was typed ---------- */
  var KINDS = {
    box:{t:'Box', g:'round'}, bar:{t:'Bar', g:'round'}, plate:{t:'Plate', g:'round'}, cast:{t:'Casting', g:'round'},
    fbox:{t:'Box of a fixed size', g:'fixed'}, fbar:{t:'Bar of a fixed size', g:'fixed'}, ftube:{t:'Tube of a fixed size', g:'fixed'},
    wh:{t:'From your warehouse', g:'taken'}, pstock:{t:'Previous operation\'s stock', g:'taken'}, presult:{t:'Previous operation\'s result', g:'taken'},
    // the empty window: a node with no stock anywhere up the tree — nothing chosen yet
    none:{t:'Choose what the stock is', g:'none'}
  };
  function fresh(){
    var mm = INCH ? function(i){ return ui(i); } : function(m){ return m; };
    return {
      kind:'box',
      box:{offs:'stb', side:mm(INCH ? 0.04 : 1), top:mm(INCH ? 0.04 : 1), bottom:0, all:mm(INCH ? 0.04 : 1), sz:'exact', orient:'xy'},
      bar:{side:mm(INCH ? 0.04 : 1), top:mm(INCH ? 0.04 : 1), bottom:0, sz:'std'},
      plate:{saw:mm(INCH ? 0.125 : 3), top:mm(INCH ? 0.031 : 1), bottom:mm(INCH ? 0.031 : 1), thick:'auto', sz:String(INCH ? ui(0.25) : 5), ax:1, ay:1, az:0, orient:'xy'},
      cast:{off:mm(INCH ? 0.08 : 2)},
      fbox:{sx:0, sy:0, sz:0, ax:1, ay:1, az:0, ox:0, oy:0, oz:mm(INCH ? 0.04 : 1)},
      fbar:{d:0, len:0, az:0, oz:mm(INCH ? 0.04 : 1)},
      ftube:{d:0, hole:0, len:0, az:0, oz:mm(INCH ? 0.04 : 1)},
      wh:{id:null, ax:1, ay:1, az:0, ox:0, oy:0, oz:mm(INCH ? 0.04 : 1)},
      pstock:{off:0}, presult:{off:0}
    };
  }
  // the fixed sizes start round the part: up to 5 mm (¼") over the part with 1 mm (0.04") on every side
  function seedFixed(s){
    var st = INCH ? ui(0.25) : 5, pad = INCH ? ui(0.04) : 1;
    if(!s.fbox.sx){ s.fbox.sx = rnd(PART.w + 2 * pad, st); s.fbox.sy = rnd(PART.d + 2 * pad, st); s.fbox.sz = rnd(PART.h + 2 * pad, st); }
    var dd = rnd(Math.hypot(PART.w, PART.d) + 2 * pad, 'std', STD.bar);
    if(!s.fbar.d){ s.fbar.d = dd; s.fbar.len = rnd(PART.h + 2 * pad, st); }
    if(!s.ftube.d){ s.ftube.d = dd; s.ftube.hole = INCH ? ui(0.5) : 12; s.ftube.len = rnd(PART.h + 2 * pad, st); }
  }

  /* ---------- the stock it makes: {shape: box | cyl | tube | cast | ref, cx cy sx sy (box, in its own turned frame) |
     d hole (cyl, tube), z0 z1, ang (°), off (cast, ref), name — the model tree's caption} ---------- */
  function sideOf(a, lo, hi, size, off){   // a: 0 low · 1 center · 2 high → [from, to]
    if(a === 0) return [lo - off, lo - off + size];
    if(a === 2) return [hi + off - size, hi + off];
    var m = (lo + hi) / 2; return [m - size / 2, m + size / 2];
  }
  function compute(s){
    var k = s.kind, r;
    if(k === 'none') return null;
    if(k === 'box'){
      var b = s.box, sd = b.offs === 'none' ? 0 : b.offs === 'all' ? b.all : b.side,
          tp = b.offs === 'none' ? 0 : b.offs === 'all' ? b.all : b.top, bt = b.offs === 'none' ? 0 : b.offs === 'all' ? b.all : b.bottom;
      var t = b.orient === 'min' ? smallest() : {a:0, x0:PART.x0, x1:PART.x1, y0:PART.y0, y1:PART.y1};
      var sx = rnd(t.x1 - t.x0 + 2 * sd, b.sz, STD.box), sy = rnd(t.y1 - t.y0 + 2 * sd, b.sz, STD.box), sz = rnd(PART.h + tp + bt, b.sz, STD.box);
      // the extra of a round-up: even on the sides; in Z under the part — the top offset stays as set, facing takes it
      r = {shape:'box', cx:(t.x0 + t.x1) / 2, cy:(t.y0 + t.y1) / 2, sx:sx, sy:sy, z1:PART.z1 + tp, z0:PART.z1 + tp - sz, ang:t.a};
      r.name = 'Stock ' + [sx, sy, sz].map(show).join(' × ');
    } else if(k === 'bar'){
      var c = s.bar, d = rnd(Math.hypot(PART.w, PART.d) + 2 * c.side, c.sz, STD.bar),
          len = rnd(PART.h + c.top + c.bottom, c.sz === 'std' ? String(INCH ? ui(0.0625) : 1) : c.sz, STD.box);
      r = {shape:'cyl', cx:0, cy:0, d:d, z1:PART.z1 + c.top, z0:PART.z1 + c.top - len, ang:0};
      r.name = 'Bar Ø' + show(d) + ' × ' + show(len);
    } else if(k === 'plate'){
      var p = s.plate, tt = p.orient === 'min' ? smallest() : {a:0, x0:PART.x0, x1:PART.x1, y0:PART.y0, y1:PART.y1};
      var zoff = p.az === 2 ? p.bottom : p.az === 1 ? 0 : p.top, need = PART.h + zoff;
      var th = p.thick === 'auto' ? autoThick(need) : +p.thick;
      var px = rnd(tt.x1 - tt.x0 + 2 * p.saw, p.sz, STD.box), py = rnd(tt.y1 - tt.y0 + 2 * p.saw, p.sz, STD.box);
      // pressed to a side the saw offset is exact there, the round-up goes to the other side
      var xs = sideOf(p.ax, tt.x0, tt.x1, px, p.saw), ys = sideOf(2 - p.ay, tt.y0, tt.y1, py, p.saw), zs = sideOf(2 - p.az, PART.z0, PART.z1, th, zoff);
      r = {shape:'box', cx:(xs[0] + xs[1]) / 2, cy:(ys[0] + ys[1]) / 2, sx:px, sy:py, z0:zs[0], z1:zs[1], ang:tt.a, thin:th < PART.h - 1e-6};
      r.name = 'Plate ' + [px, py].map(show).join(' × ') + ' × ' + (INCH ? frac(th) : show(th));
    } else if(k === 'cast'){
      r = {shape:'cast', off:s.cast.off, z0:PART.z0 - s.cast.off, z1:PART.z1 + s.cast.off,
        sx:PART.w + 2 * s.cast.off, sy:PART.d + 2 * s.cast.off, cx:0, cy:0, ang:0};
      r.name = 'Casting +' + show(s.cast.off);
    } else if(k === 'fbox' || (k === 'wh' && whItem() && whItem().shape === 'box')){
      var f = k === 'fbox' ? s.fbox : whBox(s);
      var fx = sideOf(f.ax, PART.x0, PART.x1, f.sx, f.ox), fy = sideOf(2 - f.ay, PART.y0, PART.y1, f.sy, f.oy), fz = sideOf(2 - f.az, PART.z0, PART.z1, f.sz, f.oz);
      r = {shape:'box', cx:(fx[0] + fx[1]) / 2, cy:(fy[0] + fy[1]) / 2, sx:f.sx, sy:f.sy, z0:fz[0], z1:fz[1], ang:f.turn ? 90 : 0};
      if(f.turn){ var w0 = r.sx; r.sx = r.sy; r.sy = w0; r.ang = 0; r.turned = true; }
      r.name = 'Stock ' + [f.sx, f.sy, f.sz].map(show).join(' × ');
    } else if(k === 'fbar' || k === 'ftube' || k === 'wh'){
      var g = k === 'fbar' ? s.fbar : k === 'ftube' ? s.ftube : whBar(s), gz = sideOf(2 - g.az, PART.z0, PART.z1, g.len, g.oz);
      r = {shape:k === 'ftube' ? 'tube' : 'cyl', cx:0, cy:0, d:g.d, hole:k === 'ftube' ? g.hole : 0, z0:gz[0], z1:gz[1], ang:0};
      r.name = (k === 'ftube' ? 'Tube Ø' + show(g.d) + '/' + show(g.hole) : 'Bar Ø' + show(g.d)) + ' × ' + show(g.len);
    } else {
      var o = s[k].off;
      r = {shape:'ref', off:o, z0:PART.z0 - o, z1:PART.z1 + o, sx:PART.w + 2 * o, sy:PART.d + 2 * o, cx:0, cy:0, ang:0};
      r.name = (k === 'pstock' ? 'Previous stock' : 'Previous result') + (o ? ' +' + show(o) : '');
    }
    r.sz = r.z1 - r.z0;
    return r;
  }
  function autoThick(need){ for(var i = 0; i < STD.plate.length; i++) if(STD.plate[i] >= need - 1e-6) return STD.plate[i]; return Math.ceil(need); }
  function dims(r){
    if(r.shape === 'cyl' || r.shape === 'tube') return 'Ø' + show(r.d) + (r.hole ? ' / Ø' + show(r.hole) : '') + ' × ' + show(r.sz) + ' ' + U;
    if(r.shape === 'cast') return 'the part + ' + show(r.off) + ' ' + U;
    if(r.shape === 'ref') return (S && S.kind === 'pstock' ? 'its stock' : 'its result') + (r.off ? ' + ' + show(r.off) + ' ' + U : ', as it is');
    return size3(r.sx, r.sy, r.sz);
  }

  /* ---------- the warehouse (ENCY Clouds · Assets, smartstock.warehouse) and the rules (smartstock.rules): mock data,
     kept in localStorage in place of the cloud ---------- */
  var WH_SEED = [
    {id:'w1', wh:'Stock warehouse', own:true, shape:'box', w:100, dp:50, h:40, material:'6061-T6', qty:3, location:'Rack A-2', used:3},
    {id:'w2', wh:'Stock warehouse', own:true, shape:'box', w:95, dp:45, h:35, material:'6061-T6', qty:0, location:'Rack A-2', used:5},
    {id:'w3', wh:'Stock warehouse', own:true, shape:'cyl', d:100, h:40, material:'C45', qty:2, location:'Bin 4', used:1},
    {id:'w4', wh:'Main shop · Company', own:false, shape:'box', w:160, dp:80, h:40, material:'AlMg3', qty:12, location:'Saw area', used:2, note:'Offcuts first'},
    {id:'w5', wh:'Main shop · Company', own:false, shape:'box', w:50, dp:20, h:5, material:'S235', qty:20, location:'Shelf 1', used:4, name:'Strip 50 × 20 × 5'},
    {id:'w6', wh:'Main shop · Company', own:false, shape:'cyl', d:50, h:120, material:'C45', qty:7, location:'Bin 2', used:0}
  ];
  var store = load('ency.stockWarehouse') || copy(WH_SEED);
  // the shop's rules (ENCY Clouds, smartstock.rules) — the mockup's sample set; a rule may carry a name of its own
  var RULES_SEED = [
    {kind:'plate', v:{saw:1, top:1, sz:'1'}},
    {kind:'box', v:{offs:'stb', side:1, top:1, bottom:0, sz:'1'}},
    {kind:'box', v:{offs:'none', sz:'1'}},
    {kind:'box', v:{offs:'stb', side:3, top:4, bottom:2, sz:'1'}},
    {kind:'plate', v:{saw:2.3, top:2, sz:'10'}},
    {kind:'box', v:{offs:'all', all:2, sz:'exact'}, name:'Block, 2 mm all round'},
    {kind:'box', v:{offs:'stb', side:5, top:3, bottom:10, sz:'exact'}, name:'Block, 5 mm sides, 3 mm top, 10 mm for clamping'},
    {kind:'bar', v:{side:3, top:3, bottom:3, sz:'exact'}, name:'Round bar, 3 mm all round'}
  ];
  var rules = load('ency.stockRules.v2') || copy(RULES_SEED);
  function whSave(){ keep('ency.stockWarehouse', store); }
  function itemName(it){ return it.name || (it.shape === 'box' ? 'Box ' + [it.w, it.dp, it.h].map(show).join(' × ') : 'Bar Ø' + show(it.d) + ' × ' + show(it.h)); }
  function itemSize(it){ return it.shape === 'box' ? size3(it.w, it.dp, it.h) : 'Ø' + show(it.d) + ' × ' + show(it.h) + ' ' + U; }
  function itemVol(it){ return it.shape === 'box' ? it.w * it.dp * it.h : Math.PI * it.d * it.d / 4 * it.h; }
  // does the part go in: as it lies, or turned 90° round Z (a box)
  function fits(it){
    if(it.h < PART.h - 1e-6) return false;
    if(it.shape === 'cyl') return it.d >= Math.hypot(PART.w, PART.d) - 1e-6;
    if(it.w >= PART.w && it.dp >= PART.d) return 'as is';
    if(it.dp >= PART.w && it.w >= PART.d) return 'turned';
    return false;
  }
  function whItem(){ var id = S && S.wh.id; return store.filter(function(i){ return i.id === id; })[0] || null; }
  // a piece taken from the warehouse: a box / bar of its size, the part in the middle of XY, the top offset as far as the
  // height allows; a box the part goes in only turned is turned
  function whBox(s){
    var it = whItem(), w = s.wh, f = fits(it) === 'turned';
    return {sx:it.w, sy:it.dp, sz:it.h, ax:w.ax, ay:w.ay, az:w.az, ox:w.ox, oy:w.oy, oz:Math.min(w.oz, Math.max(0, it.h - PART.h)), turn:f};
  }
  function whBar(s){ var it = whItem(); return {d:it.d, len:it.h, az:s.wh.az, oz:Math.min(s.wh.oz, Math.max(0, it.h - PART.h))}; }
  function smallestFit(){
    return store.filter(function(i){ return i.qty > 0 && fits(i); }).sort(function(a, b){ return itemVol(a) - itemVol(b); })[0] || null;
  }
  function offline(){ var a = document.querySelector('.app'); return !!(a && a.classList.contains('offline')); }

  // a rule: how a stock round the part is made — its kind and values; its name says it ("Box +1, top 1 · 5 mm")
  function ruleOf(s){
    if(!s) return null;
    var k = s.kind;
    if(k === 'box') return {kind:k, v:copy(s.box)};
    if(k === 'bar') return {kind:k, v:copy(s.bar)};
    if(k === 'plate'){ var p = copy(s.plate); delete p.ax; delete p.ay; return {kind:k, v:p}; }
    if(k === 'cast') return {kind:k, v:copy(s.cast)};
    return null;
  }
  // the name from the values, as the extension names them (Rules.NameOf): "Box +1, top 1 · 5 mm", "Box tight · 1 mm",
  // "Plate saw +3, top 1 · std", "Casting +2"; exact adds nothing
  function szName(sz){ return sz === 'exact' ? '' : ' · ' + (sz === 'std' ? 'std' : stepTxt(+sz)); }
  function ruleName(r){
    if(r.name) return r.name;
    var v = r.v;
    if(r.kind === 'cast') return 'Casting +' + show(v.off);
    if(r.kind === 'plate') return 'Plate saw +' + show(v.saw) + ', ' + (v.az === 2 ? 'bottom ' + show(v.bottom) : 'top ' + show(v.top)) + szName(v.sz);
    var offs = r.kind === 'box' ? v.offs : 'stb';
    return (r.kind === 'box' ? 'Box' : 'Bar') + (offs === 'none' ? ' tight' : offs === 'all' ? ' +' + show(v.all) :
      ' +' + show(v.side) + ', top ' + show(v.top) + (v.bottom ? ', bottom ' + show(v.bottom) : '')) + szName(v.sz);
  }
  // the same rule: the same kind and the values that count for it (Rules.Same)
  function sameRule(a, b){
    if(!a || !b || a.kind !== b.kind) return false;
    var x = a.v, y = b.v;
    function N(p, q){ return Math.abs((p || 0) - (q || 0)) < 1e-6; }
    if(a.kind === 'cast') return N(x.off, y.off);
    if(String(x.sz) !== String(y.sz)) return false;
    if(a.kind === 'plate') return N(x.saw, y.saw) && N(x.top, y.top);
    var o = a.kind === 'box' ? x.offs : 'stb';
    if(a.kind === 'box' && x.offs !== y.offs) return false;
    if(o === 'none') return true;
    if(o === 'all') return N(x.all, y.all);
    return N(x.side, y.side) && N(x.top, y.top) && N(x.bottom, y.bottom);
  }
  function ruleCur(){ var r = ruleOf(S); return rules.filter(function(x){ return sameRule(x, r); })[0] || null; }

  /* ---------- the stocks, as ENCY keeps them: no project list — a stock belongs to a part; a part without one takes
     its setup's, a setup without one the machine's (two stocks are mostly two parts, each with its own Workpiece
     tab). OWN: tree row id → its own stock. An operation has its own or starts from the previous one's result.
     S — the stock being edited: the window's session copy while it is open, else the inspector's (its own one,
     changed in place while the tab's Edit is on; an inherited one is only shown) ---------- */
  var OWN = {}, node = null, S = null, isNew = false;
  function own(row){ return row ? OWN[row.dataset.id] || null : null; }
  function parentRow(row){ var p = row && row.dataset.parent; return p ? tree.querySelector('.trow[data-id="' + p + '"]') : null; }
  function rowName(row){ var n = row && row.querySelector('.rlabel span'); return n ? n.textContent.trim() : ''; }
  // the stock that holds for a row: its own, else the nearest one up the tree (part → setup → machine); an operation
  // does not inherit — without its own it starts from the previous operation's result
  function holds(row){
    if(!row) return null;
    if(OWN[row.dataset.id]) return {S:OWN[row.dataset.id], from:row};
    if(row.dataset.type === 'operation') return null;
    for(var r = parentRow(row); r; r = parentRow(r)) if(OWN[r.dataset.id]) return {S:OWN[r.dataset.id], from:r};
    return null;
  }
  function nameOf(st){ var k = S; S = st; var r = compute(st); S = k; return r ? r.name : 'No stock yet'; }
  function sel(){ return tree.querySelector('.trow.tsel'); }
  function firstSetup(row){ var s = tree.querySelector('.trow[data-type="setup"]'); return !row || row === s; }
  function prevOk(){ return !(node && node.dataset.type === 'setup' && firstSetup(node)) && !(node && node.dataset.type === 'machine'); }

  /* =====================================================================================
     the window
     ===================================================================================== */
  var win = document.createElement('div');
  win.className = 'stpanel arw stk'; win.id = 'stockWin';
  win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'Stock');
  win.innerHTML =
    '<div class="arw-head"><span class="arw-title">Stock</span>' +
      '<button class="stk-whb" id="stkWhBtn" title="Stock warehouse — ENCY Clouds">' + WH + '</button>' +
      '<button class="arw-close" data-x title="Cancel (Esc)">' + X + '</button></div>' +
    '<div class="stk-cols"><div class="stk-main">' +
      '<div class="stk-rows" id="stkRows"></div>' +
      '<div class="line arw-div"></div>' +
      '<div class="stk-sum" id="stkSum"></div>' +
      '<div class="stk-gap"></div>' +
      '<div class="stk-offer" id="stkOffer"></div>' +
      '<div class="hl-foot stk-foot"><button class="tconf-btn stk-save" id="stkSave">Save<img class="i16" src="' + A.ddchev + '" alt=""></button>' +
        '<span class="hl-note"></span><button class="tconf-btn" data-x>Cancel</button><button class="tconf-btn thr-ok" id="stkOk" title="OK (Ctrl+Enter)">OK</button></div>' +
    '</div><div class="stk-side" id="stkSide" hidden></div></div>';
  vp.appendChild(win);
  var rowsEl = win.querySelector('#stkRows'), sumEl = win.querySelector('#stkSum'), offerEl = win.querySelector('#stkOffer'),
      side = win.querySelector('#stkSide'), whBtn = win.querySelector('#stkWhBtn');
  // where the form shows: the window (while open) and the inspector's Workpiece tab (while it is the tab) — both
  // show the same S, so a change in one shows in the other
  function forms(){
    var f = [];
    if(isOpen()) f.push({rows:rowsEl, sum:sumEl});
    var ins = INSP.irows.querySelector('.stk-ins .stk-rows');
    if(ins) f.push({rows:ins, sum:INSP.irows.querySelector('.stk-ins .stk-sum')});
    return f;
  }
  // the head drags it; a double-click brings it back
  function dragBy(win){
    var head = win.querySelector('.arw-head');
    head.addEventListener('pointerdown', function(e){
      if(e.button !== 0 || e.target.closest('button')) return;
      e.preventDefault();
      var x0 = e.clientX, y0 = e.clientY, l0 = win.offsetLeft, t0 = win.offsetTop, v = vp.getBoundingClientRect();
      document.body.classList.add('thr-moving');
      win.style.top = t0 + 'px'; win.style.bottom = 'auto';   // a window anchored to the bottom moves by its top
      function mv(ev){
        win.style.left = clamp(l0 + ev.clientX - x0, 8, v.width - win.offsetWidth - 8) + 'px';
        win.style.top = clamp(t0 + ev.clientY - y0, 8, v.height - win.offsetHeight - 8) + 'px';
      }
      function up(){ document.body.classList.remove('thr-moving'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    head.addEventListener('dblclick', function(e){ if(!e.target.closest('button')){ win.style.left = ''; win.style.top = ''; win.style.bottom = ''; } });
  }
  dragBy(win);
  function isOpen(){ return win.classList.contains('open'); }

  /* ---------- the form: label column + controls (24px), the hint is the label's tooltip ---------- */
  var TIPS = {
    kind:['Stock', 'What the stock is: made round the part, a size you set, or taken — from the warehouse or the previous operation.'],
    offs:['Stock offsets', 'None — the part\'s own box. Sides and top-bottom — one offset for the four sides, the top and the bottom apart. All sides — one offset everywhere.'],
    side:['Side offset', 'Added on each of the four sides.'],
    radial:['Side offset', 'Added round the bar: the diameter grows by twice this.'],
    top:['Top offset', 'Above the part. Facing takes it — a round-up never changes it.'],
    bottom:['Bottom offset', 'Under the part.'],
    all:['Offset', 'One offset on all six sides.'],
    sz:['Size', 'Exact — the part with its offsets. Round up to — to a step. Standard sizes — the next size of the stock row. The extra goes even on the sides, under the part in Z.'],
    orient:['Orientation', 'Along X/Y — the stock\'s sides along the axes. Smallest box — turned round Z so the part\'s box in XY is the smallest (0…89°, by 0.1°).'],
    thick:['Thickness', 'By default the thinnest standard plate the part and its offset go in. Pick another or type your own.'],
    saw:['Saw offset', 'Added round the part in X and Y — where the saw cuts the piece out of the plate.'],
    xysz:['X/Y size', 'How the cut piece is sized in plan: exact, up to a step, or to the standard widths.'],
    pos:['Part position', 'Where the part sits in the stock: pressed to a side or in the middle (XY — seen from above, back at the top; Z — top, middle, bottom). A pressed side keeps its offset exact; the rest goes to the other side.'],
    fsize:['Size', 'The stock\'s size.'],
    foff:['Offset', 'From the side the part is pressed to, per axis.'],
    dia:['Diameter', 'The bar\'s outer diameter.'],
    hole:['Hole', 'The tube\'s inner diameter.'],
    len:['Length', 'Along Z.'],
    cast:['Casting offset', 'Added on every face of the part — the stock has the part\'s shape, not a box.'],
    poff:['Offset', 'Added on every face of what the previous operation leaves. 0 — exactly that.'],
    item:['Warehouse', 'The piece taken from the warehouse. Pick another in the panel on the right.']
  };
  /* a row of the form: the label in a fixed column flush with the title, the control in the rest; the hint is the
     label's own tooltip (no "i" slot — it pushed every label in) */
  function row(tip, label, ctl, cls){
    return '<div class="stk-row' + (cls ? ' ' + cls : '') + '" data-tip="' + tip + '"><span class="stk-l">' + (label ? gl(ROW_GL[tip]) + '<span>' + label + '</span>' : '') + '</span>' +
      '<div class="stk-c">' + ctl + '</div></div>';
  }
  // a field: Core's input at 24px; opt.pre — a quiet name inside on the left (Side, X, Ø), the unit on the right
  function fld(k, v, unit, opt){
    opt = opt || {};
    return '<span class="input stk-iv' + (opt.bad ? ' bad' : '') + (opt.ro ? ' ro' : '') + '"' + (opt.title ? ' title="' + esc(opt.title) + '"' : '') + '>' +
      (opt.pre ? '<b>' + opt.pre + '</b>' : '') +
      '<input data-k="' + k + '" value="' + (v == null ? '' : show(v)) + '"' + (opt.ro ? ' readonly tabindex="-1"' : '') + ' spellcheck="false" autocomplete="off">' +
      (unit === '' ? '' : '<i>' + (unit == null ? U : unit) + '</i>') + '</span>';
  }
  function dd(k, v, title, icon){ return '<button class="dropdown hl-edd stk-dd" data-k="' + k + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + (icon ? '<span class="stk-ddi">' + gl(icon) + '</span>' : '') + '<span class="v">' + esc(v) + '</span><img class="i16" src="' + A.ddchev + '" alt=""></button>'; }
  // Part position: XY — 3 × 3 (seen from above, back on top), Z — a column of 3; which ones there are depends on the kind
  function posCtl(o, xy){
    var h = '<span class="stk-pos">';
    if(xy){
      h += '<span class="stk-pg"><span class="stk-grid">';
      var NAMES = [['Back left', 'Back', 'Back right'], ['Left', 'Center', 'Right'], ['Front left', 'Front', 'Front right']];
      for(var r = 0; r < 3; r++) for(var c = 0; c < 3; c++)
        h += '<i data-pos="' + c + ',' + r + '" class="' + (o.ax === c && o.ay === r ? 'on' : '') + '" title="' + NAMES[r][c] + '"></i>';
      h += '</span><span class="stk-ax">XY · from above</span></span>';
    }
    h += '<span class="stk-pg"><span class="stk-zcol">';
    ['Top', 'Middle', 'Bottom'].forEach(function(t, i){ h += '<i data-posz="' + i + '" class="' + (o.az === i ? 'on' : '') + '" title="' + t + '"></i>'; });
    return h + '</span><span class="stk-ax">Z</span></span></span>';
  }
  // fields of one group on one line (Side Top Bottom, X Y Z, Ø Z): each named inside, the unit once — in the label
  function trio(list){ return '<span class="stk-trio">' + list.map(function(f){ var o = f[3] || {}; o.pre = f[2]; return fld(f[0], f[1], '', o); }).join('') + '</span>'; }
  var SZ_OPTS = function(stdName){
    return [['exact', 'Exact — part + offsets']].concat(STD.steps.map(function(s){ return [String(s), 'Round up to ' + stepTxt(s)]; }), [['std', stdName]]);
  };
  function szLabel(sz, stdName){ var o = SZ_OPTS(stdName).filter(function(x){ return x[0] === String(sz); })[0]; return o ? o[1] : String(sz); }
  var BOX_STD = INCH ? 'Standard inch sizes' : 'Standard sizes', BAR_STD = INCH ? 'Standard inch diameters' : 'Standard diameters',
      PL_STD = INCH ? 'Standard inch widths' : 'Standard widths';

  function kindLabel(){
    var rc = ruleCur();
    if(KINDS[S.kind].g === 'round' && rc) return ruleName(rc);
    if(S.kind === 'wh' && whItem()) return 'Warehouse: ' + itemName(whItem());
    return KINDS[S.kind].t;
  }
  // a tile's word: short — its group's caption says the rest ("Fixed size" · Box)
  var TILE = {wh:'Warehouse', presult:'Previous result'};
  function tile(k){ return '<button class="stk-tile" data-kind="' + k + '" title="' + esc(KINDS[k].t) + '">' + gl(k) + '<span>' + (TILE[k] || KINDS[k].t.replace(' of a fixed size', '')) + '</span></button>'; }
  function build(){
    var k = S.kind, h = row('kind', 'Stock', dd('kind', kindLabel(), '', k === 'none' ? '' : S.kind));
    if(k === 'none'){
      h = h.replace('stk-dd"', 'stk-dd ph"');
      var no = prevOk() ? '' : ' disabled title="The first setup has no previous operation"';
      h += '<div class="stk-start">' +
        '<div class="stk-cap2">Round the part</div><div class="stk-tiles">' + ['box', 'bar', 'plate', 'cast'].map(tile).join('') + '</div>' +
        '<div class="stk-cap2">Fixed size</div><div class="stk-tiles">' + ['fbox', 'fbar', 'ftube'].map(tile).join('') + '</div>' +
        '<div class="stk-cap2">Taken</div><div class="stk-tiles">' + tile('wh') +
          tile('presult').replace('<button', '<button' + no) + '</div></div>';
      forms().forEach(function(f){ f.rows.innerHTML = h; });
      if(!isOpen()) rowsEl.innerHTML = h;
      sync(); return;
    }
    if(k === 'box'){
      var b = S.box;
      // the offsets are one group: how they are set, then their values on one line under it
      h += row('offs', 'Offsets, ' + U, dd('offs', {none:'None', stb:'Sides and top-bottom', all:'All sides'}[b.offs]));
      if(b.offs === 'stb') h += row('side', '', trio([['box.side', b.side, 'Side'], ['box.top', b.top, 'Top'], ['box.bottom', b.bottom, 'Bottom']]));
      if(b.offs === 'all') h += row('all', '', fld('box.all', b.all, '', {pre:'All sides'}));
      h += row('sz', 'Size', dd('box.sz', szLabel(b.sz, BOX_STD))) + row('orient', 'Orientation', dd('box.orient', b.orient === 'min' ? 'Smallest box' : 'Along X/Y'));
    } else if(k === 'bar'){
      var c = S.bar;
      h += row('radial', 'Offsets, ' + U, trio([['bar.side', c.side, 'Side'], ['bar.top', c.top, 'Top'], ['bar.bottom', c.bottom, 'Bottom']])) +
        row('sz', 'Size', dd('bar.sz', szLabel(c.sz, BAR_STD)));
    } else if(k === 'plate'){
      var p = S.plate, r = compute(S), need = PART.h + (p.az === 2 ? p.bottom : p.az === 1 ? 0 : p.top);
      h += row('thick', 'Thickness', dd('plate.thick', p.thick === 'auto' ? 'Auto — ' + thick(autoThick(need)) : thick(+p.thick), r.thin ? 'Thinner than the part' : '')) +
        row('xysz', 'X/Y size', dd('plate.sz', szLabel(p.sz, PL_STD))) +
        row('saw', 'Offsets, ' + U, trio([['plate.saw', p.saw, 'Saw']].concat(p.az === 2 ? [['plate.bottom', p.bottom, 'Bottom']] : p.az === 0 ? [['plate.top', p.top, 'Top']] : []))) +
        row('pos', 'Part position', posCtl(p, true), 'stk-tall') +
        row('orient', 'Orientation', dd('plate.orient', p.orient === 'min' ? 'Smallest box' : 'Along X/Y'));
    } else if(k === 'cast'){
      h += row('cast', 'Offset, ' + U, fld('cast.off', S.cast.off, '', {pre:'Every face'}));
    } else if(k === 'fbox'){
      var f = S.fbox;
      h += row('fsize', 'Size, ' + U, trio([['fbox.sx', f.sx, 'X'], ['fbox.sy', f.sy, 'Y'], ['fbox.sz', f.sz, 'Z']])) +
        row('pos', 'Part position', posCtl(f, true), 'stk-tall') + offRow('fbox', f, true);
    } else if(k === 'fbar' || k === 'ftube'){
      var g = S[k];
      h += row('fsize', 'Size, ' + U, trio(k === 'fbar' ? [[k + '.d', g.d, 'Ø'], [k + '.len', g.len, 'Z']] :
          [[k + '.d', g.d, 'Ø'], [k + '.hole', g.hole, 'Hole', {bad:g.hole >= g.d}], [k + '.len', g.len, 'Z']])) +
        row('pos', 'Part position', posCtl(g, false), 'stk-tall') + offRow(k, g, false);
    } else if(k === 'wh'){
      var it = whItem();
      if(!it) h += row('item', '', '<span class="stk-note">Pick a piece in the warehouse on the right.</span>');
      else {
        var w = S.wh, box = it.shape === 'box';
        // the piece's size as the fixed size's fields, read-only: the offsets stand under their axes as there
        var ro = {ro:true, title:'The piece\'s size — pick another in the warehouse'};
        h += row('item', 'Size, ' + U, trio(box ? [['wh.w', it.w, 'X', ro], ['wh.dp', it.dp, 'Y', ro], ['wh.h', it.h, 'Z', ro]] : [['wh.d', it.d, 'Ø', ro], ['wh.h', it.h, 'Z', ro]])) +
          row('pos', 'Part position', posCtl(w, box), 'stk-tall') + offRow('wh', w, box);
      }
    } else {
      h += row('poff', 'Offset, ' + U, fld(k + '.off', S[k].off, '', {pre:'Every face'}));
    }
    forms().forEach(function(f){ f.rows.innerHTML = h; });
    if(!isOpen()) rowsEl.innerHTML = h;   // the window's own copy (fitRows measures it)
    sync();
  }
  // the offsets of the pressed sides, one field per axis that is not in the middle
  // each field stands under its axis in the Size row above (an axis in the middle leaves its column empty)
  function offRow(k, o, xy){
    var slots = xy ? [o.ax !== 1 && [k + '.ox', o.ox, 'X'], o.ay !== 1 && [k + '.oy', o.oy, 'Y']] : k === 'ftube' ? [false, false] : [false];
    slots.push(o.az !== 1 && [k + '.oz', o.oz, 'Z']);
    if(!slots.some(Boolean)) return '';
    return row('foff', 'Offsets, ' + U, '<span class="stk-trio">' + slots.map(function(f){
      return f ? fld(f[0], f[1], '', {pre:f[2]}) : '<span class="stk-slot"></span>'; }).join('') + '</span>');
  }
  // the window is as tall as with the tallest kind (each built once at opening), so the offer and the buttons never
  // move; the sizes follow the rows, the slack goes under them — above the offer and the buttons, pinned to the foot
  function fitRows(){
    var keepK = S.kind, keepWh = S.wh.id, max = 0, main = win.querySelector('.stk-main');
    main.style.minHeight = '';
    ['none', 'box', 'bar', 'plate', 'cast', 'fbox', 'fbar', 'ftube', 'wh', 'pstock'].forEach(function(k){
      S.kind = k; if(k === 'wh' && !S.wh.id){ var f0 = smallestFit(); S.wh.id = f0 ? f0.id : null; }
      build(); max = Math.max(max, rowsEl.offsetHeight);
    });
    S.kind = keepK; S.wh.id = keepWh;
    build();
    main.style.minHeight = (main.offsetHeight - rowsEl.offsetHeight + max) + 'px';
  }
  // the parts that follow every change: the sizes at the bottom, the kind's caption, the view
  function sync(){
    var r = compute(S);
    var sumH = !r ? '<div class="stk-row stk-sl"><span class="stk-l">' + gl('part') + '<span>Part</span></span><b class="q">' + size3(PART.w, PART.d, PART.h) + '</b></div>' +
      '<div class="stk-row stk-sl"><span class="stk-l">' + gl('stock') + '<span>Stock</span></span><b class="q">—</b></div>' :
      '<div class="stk-row stk-sl"><span class="stk-l">' + gl('part') + '<span>Part</span></span><b class="q">' + size3(PART.w, PART.d, PART.h) + '</b></div>' +
      '<div class="stk-row stk-sl"><span class="stk-l">' + gl('stock') + '<span>Stock</span></span><b' + (r.thin ? ' class="bad" title="Thinner than the part"' : '') + '>' + dims(r) +
        (r.ang || r.turned ? '<i> · turned ' + (r.turned ? 90 : trim(r.ang, 1)) + '°</i>' : S.kind !== 'wh' && ((S.kind === 'box' && S.box.orient === 'min') || (S.kind === 'plate' && S.plate.orient === 'min')) ? '<i> · along X/Y is the smallest</i>' : '') + '</b></div>';
    var F = forms(); if(!isOpen()) F.push({rows:rowsEl, sum:sumEl});
    F.forEach(function(f){
      f.sum.innerHTML = sumH;
      var kv = f.rows.querySelector('.stk-dd[data-k="kind"] .v'); if(kv) kv.textContent = kindLabel();
      var ki = f.rows.querySelector('.stk-dd[data-k="kind"] .stk-ddi'); if(ki) ki.innerHTML = gl(S.kind);
      var tv = f.rows.querySelector('.stk-dd[data-k="plate.thick"]');
      if(tv){ var p = S.plate, need = PART.h + (p.az === 2 ? p.bottom : p.az === 1 ? 0 : p.top);
        tv.querySelector('.v').textContent = p.thick === 'auto' ? 'Auto — ' + thick(autoThick(need)) : thick(+p.thick);
        tv.classList.toggle('bad', !!r.thin); }
    });
    insListSync();
    whBtn.classList.toggle('on', !side.hidden);
    var okB = win.querySelector('#stkOk'); okB.disabled = S.kind === 'none'; okB.title = S.kind === 'none' ? 'Choose what the stock is first' : 'OK (Ctrl+Enter)';
    offerSync();
    if(!side.hidden) sideList();
    if(VIEW) VIEW.draw();
  }

  /* ---------- typing, the wheel, Enter — in the window and in the inspector alike ---------- */
  function onForm(type, fn, opt){
    rowsEl.addEventListener(type, fn, opt);
    // a click in the inspector: captured — before app.js's own dropdown handler on #irows, which would open the
    // inspector's generic menu (and ours would close it); the form's handler stops it there
    INSP.irows.addEventListener(type, function(e){ if(type === 'mouseleave' || (e.target.closest && e.target.closest('.stk-ins .stk-rows'))) fn(e); }, type === 'click' ? true : opt);
  }
  function setKey(k, v){ var p = k.split('.'); S[p[0]][p[1]] = v; }
  // the same field in the other form (window ↔ inspector) shows the value too
  function mirror(i, v){ forms().forEach(function(f){ var o = f.rows.querySelector('input[data-k="' + i.dataset.k + '"]'); if(o && o !== i){ o.value = show(v); o.parentNode.classList.remove('bad'); } }); }
  function getKey(k){ var p = k.split('.'); return S[p[0]][p[1]]; }
  // a value that cannot be: negative, a hole wider than the tube, a size smaller than the part
  function okVal(k, v){
    if(v == null || v < 0) return false;
    if(/^(fbox\.s[xyz]|fbar\.d|ftube\.d|fbar\.len|ftube\.len)$/.test(k) && v <= 0) return false;
    return true;
  }
  onForm('input', function(e){
    var i = e.target.closest('input[data-k]'); if(!i || i.readOnly) return;
    var v = parse(i.value), ok = okVal(i.dataset.k, v);
    i.parentNode.classList.toggle('bad', !ok);
    if(ok){ setKey(i.dataset.k, v); mirror(i, v); sync(); badSync(); }
  });
  onForm('focusout', function(e){
    var i = e.target.closest('input[data-k]'); if(!i || i.readOnly) return;
    if(!i.parentNode.classList.contains('bad')) i.value = show(getKey(i.dataset.k));
  });
  // the tube's hole stays inside it
  function badSync(){
    if(S.kind !== 'ftube') return;
    forms().forEach(function(f){ var hf = f.rows.querySelector('input[data-k="ftube.hole"]'); if(hf) hf.parentNode.classList.toggle('bad', S.ftube.hole >= S.ftube.d); });
  }
  // the wheel over a field: ± a step (1 mm / 0.01"; Shift — a tenth)
  onForm('wheel', function(e){
    var i = e.target.closest('.stk-iv:not(.ro)'); i = i && i.querySelector('input'); if(!i) return;
    e.preventDefault();
    var st = (INCH ? ui(0.01) : 1) * (e.shiftKey ? 0.1 : 1), v = Math.max(0, (getKey(i.dataset.k) || 0) + (e.deltaY < 0 ? st : -st));
    v = Math.round(v / st) * st;
    setKey(i.dataset.k, v); i.value = show(v); mirror(i, v); i.parentNode.classList.remove('bad'); sync(); badSync();
  }, {passive:false});

  /* ---------- the dropdowns ---------- */
  function menu(dd, items, minW){
    if(dd.classList.contains('dd-open')){ MENU.close(); return; }
    MENU.show(dd.getBoundingClientRect(), items, dd, minW || dd.offsetWidth);
  }
  function opt(label, cur, fn, more){ var o = {label:label, cur:cur, onPick:function(){ fn(); build(); }}; for(var k in more || {}) o[k] = more[k]; return o; }
  function kindMenu(dd){
    var it = [], rc = ruleCur();
    it.push({head:'Round the part'});
    ['box', 'bar', 'plate', 'cast'].forEach(function(k){ it.push(opt(KINDS[k].t, S.kind === k && !rc, function(){ S.kind = k; }, {icon:gl(k)})); });
    it.push({head:'Your rules'});
    if(!rules.length) it.push({label:'None yet — Save ▾ → Rule from these values', dis:true});
    rules.forEach(function(r){ it.push(opt(ruleName(r), rc === r, function(){ applyRule(r); }, {icon:gl(r.kind)})); });
    it.push({head:'Fixed size'});
    ['fbox', 'fbar', 'ftube'].forEach(function(k){ it.push(opt(KINDS[k].t, S.kind === k, function(){ seedFixed(S); S.kind = k; }, {icon:gl(k)})); });
    it.push({head:'Taken'});
    var wi = whItem();
    it.push(opt(wi ? 'Warehouse: ' + itemName(wi) : KINDS.wh.t, S.kind === 'wh', function(){ takeSmallest(); if(isOpen()) sideOpen(true); else whwOpen(true); if(insOn && !isOpen()) renderIns(); }, {icon:gl('wh')}));
    var no = prevOk() ? {} : {dis:true, title:'The first setup has no previous operation'};
    it.push(opt(KINDS.pstock.t, S.kind === 'pstock', function(){ S.kind = 'pstock'; }, Object.assign({icon:gl('pstock')}, no)));
    it.push(opt(KINDS.presult.t, S.kind === 'presult', function(){ S.kind = 'presult'; }, Object.assign({icon:gl('presult')}, no)));
    menu(dd, it, 240);
  }
  function applyRule(r){ S.kind = r.kind; var v = copy(r.v); for(var k in v) S[r.kind][k] = v[k]; }
  onForm('click', function(e){
    var tl = e.target.closest('.stk-tile');
    if(tl){
      e.stopPropagation(); if(tl.disabled) return;
      var kk = tl.dataset.kind;
      if(kk === 'wh'){ takeSmallest(); if(isOpen()) sideOpen(true); else whwOpen(true); build(); return; }
      seedFixed(S); S.kind = kk; build(); return;
    }
    var d = e.target.closest('.stk-dd');
    if(d){
      e.stopPropagation();
      var k = d.dataset.k;
      if(k === 'kind') return kindMenu(d);
      if(k === 'offs') return menu(d, [['none', 'None'], ['stb', 'Sides and top-bottom'], ['all', 'All sides']].map(function(o){
        return opt(o[1], S.box.offs === o[0], function(){ S.box.offs = o[0]; }); }));
      if(/\.sz$/.test(k)){
        var kk = k.split('.')[0], nm = kk === 'bar' ? BAR_STD : kk === 'plate' ? PL_STD : BOX_STD, list = SZ_OPTS(nm), its = [];
        list.forEach(function(o, i){
          if(i === 1 || i === list.length - 1) its.push({sep:true});
          its.push(opt(o[1], String(S[kk].sz) === o[0], function(){ S[kk].sz = o[0]; }));
        });
        return menu(d, its);
      }
      if(/\.orient$/.test(k)){ var ko = k.split('.')[0];
        return menu(d, [['xy', 'Along X/Y'], ['min', 'Smallest box']].map(function(o){ return opt(o[1], S[ko].orient === o[0], function(){ S[ko].orient = o[0]; }); })); }
      if(k === 'plate.thick'){
        var p = S.plate, need = PART.h + (p.az === 2 ? p.bottom : p.az === 1 ? 0 : p.top), a = autoThick(need), ti = [opt('Auto — ' + thick(a), p.thick === 'auto', function(){ p.thick = 'auto'; }), {sep:true}];
        // only the plates the part with its offset goes in
        STD.plate.filter(function(t){ return t >= need - 1e-6; }).slice(0, 8).forEach(function(t){
          ti.push(opt(thick(t), p.thick !== 'auto' && Math.abs(+p.thick - t) < 1e-6, function(){ p.thick = String(t); })); });
        ti.push({sep:true});
        ti.push({label:'Your own…', onPick:function(){ customThick(d); }});
        return menu(d, ti);
      }
    }
    var g = e.target.closest('.stk-grid i, .stk-zcol i');
    if(g){ e.stopPropagation(); pos(g); }
  });
  // your own thickness: the dropdown turns into a field for a moment; Enter / leaving keeps it, Esc goes back
  function customThick(d){
    var p = S.plate, ctl = d.parentNode, was = p.thick;
    ctl.innerHTML = fld('plate.thickv', p.thick === 'auto' ? autoThick(PART.h + p.top) : +p.thick);
    var i = ctl.querySelector('input'); i.focus(); i.select();
    var done = false;
    function end(ok){
      if(done) return; done = true;
      var v = parse(i.value);
      p.thick = ok && v > 0 ? String(v) : was;
      build();
    }
    i.addEventListener('keydown', function(ev){ if(ev.key === 'Enter'){ ev.preventDefault(); ev.stopPropagation(); end(true); } if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); end(false); } });
    i.addEventListener('blur', function(){ end(true); });
    i.addEventListener('input', function(ev){ ev.stopPropagation(); });
  }
  // Part position: a click presses the part to that side; a fixed stock stays where it is — the offset is counted
  // anew from the new side
  function pos(cell){
    var k = S.kind, o = S[k];
    var r = compute(S), x0 = r.cx - r.sx / 2, x1 = r.cx + r.sx / 2, y0 = r.cy - r.sy / 2, y1 = r.cy + r.sy / 2;
    var fixed = k === 'fbox' || k === 'fbar' || k === 'ftube' || k === 'wh';
    function off(a, lo, hi, s0, s1, cur){ return a === 0 ? Math.max(0, lo - s0) : a === 2 ? Math.max(0, s1 - hi) : cur; }
    if(cell.dataset.pos != null){
      var c = cell.dataset.pos.split(',').map(Number);
      o.ax = c[0]; o.ay = c[1];
      if(fixed){ o.ox = off(o.ax, PART.x0, PART.x1, x0, x1, o.ox); o.oy = off(2 - o.ay, PART.y0, PART.y1, y0, y1, o.oy); }
    } else {
      o.az = +cell.dataset.posz;
      if(fixed) o.oz = off(2 - o.az, PART.z0, PART.z1, r.z0, r.z1, o.oz);
    }
    build();
  }

  /* ---------- the offer: a piece of the warehouse that fits (for a new stock) — or what Save did ---------- */
  var offerOff = false, note = null, noteT = 0;
  function offerSync(){
    if(note){ offerEl.innerHTML = '<span class="stk-of-t' + (note.ok ? ' ok' : '') + '">' + esc(note.t) + '</span>'; offerEl.classList.add('on'); return; }
    var it = isNew && !offerOff && S.kind !== 'wh' && !offline() ? smallestFit() : null;
    offerEl.classList.toggle('on', !!it);
    offerEl.innerHTML = it ? '<span class="stk-of-t"><b>' + esc(itemName(it)) + '</b> in your warehouse fits</span>' +
      '<button class="hl-warn-b" data-of="use" data-id="' + it.id + '">Use</button><button class="stk-of-x" data-of="x" title="Not now">' + X + '</button>' : '';
  }
  function say(t, ok){ if(!isOpen()){ insSay(t); return; } note = {t:t, ok:ok}; offerSync(); clearTimeout(noteT); noteT = setTimeout(function(){ note = null; offerSync(); }, 3500); }
  offerEl.addEventListener('click', function(e){
    var b = e.target.closest('[data-of]'); if(!b) return;
    e.stopPropagation();
    if(b.dataset.of === 'x'){ offerOff = true; offerSync(); return; }
    take(b.dataset.id);
  });
  // the stock to change for the inspector's node: its own; a node without one gets its own now — a copy of what it
  // inherited, else a Box round the part — and the tab goes into editing
  function ensureS(){
    if(isOpen()) return S;
    if(!insNode) return null;
    var id = insNode.dataset.id;
    if(!OWN[id]){ var h = holds(insNode), st = h ? copy(h.S) : fresh(); seedFixed(st); OWN[id] = st; }
    S = OWN[id]; node = insNode; insEdit = true;
    return S;
  }
  function take(id){
    var it = store.filter(function(i){ return i.id === id; })[0]; if(!it || !ensureS()) return;
    S.kind = 'wh'; S.wh.id = id; S.wh.ax = 1; S.wh.ay = 1; S.wh.az = 0;
    it.used = (it.used || 0) + 1; it.last = Date.now(); whSave();
    if(!isOpen() && insOn) renderIns(); else build();
  }
  function takeSmallest(){
    if(!ensureS()) return;
    S.kind = 'wh';
    if(!whItem()){ var it = smallestFit(); if(it) take(it.id); }
  }

  /* ---------- Save ▾: the stock to the warehouse, a rule from these values ---------- */
  win.querySelector('#stkSave').addEventListener('click', function(e){
    e.stopPropagation();
    var b = e.currentTarget, r = compute(S) || {shape:'none'}, shp = r.shape === 'box' ? 'box' : r.shape === 'cyl' ? 'cyl' : null, rl = ruleOf(S);
    var whWhy = offline() ? 'ENCY Clouds is not reachable' : r.shape === 'none' ? 'Choose what the stock is first' : !shp ? (r.shape === 'tube' ? 'The warehouse keeps boxes and bars' : 'Only a box or a bar goes to the warehouse') : '';
    var ruWhy = offline() ? 'ENCY Clouds is not reachable' : !rl ? 'A rule keeps how a stock round the part is made — this one is ' + (KINDS[S.kind].g === 'fixed' ? 'a fixed size' : 'taken') : ruleCur() ? 'This rule is saved already' : '';
    menu(b, [
      {label:'Stock to warehouse', icon:gl('wh'), dis:!!whWhy, title:whWhy || 'Keep this stock in your warehouse: the same piece there gets one more', onPick:function(){ toWarehouse(r, shp); }},
      {label:'Rule from these values', icon:gl('rule'), dis:!!ruWhy, title:ruWhy || 'Keep how this stock is made — it is listed under Your rules', onPick:function(){ toRule(rl); }}
    ], 200);
  });
  function toWarehouse(r, shp){
    var sz = r.sz, same = store.filter(function(i){
      return i.own && i.shape === shp && Math.abs(i.h - sz) < 1e-3 && (shp === 'cyl' ? Math.abs(i.d - r.d) < 1e-3 : Math.abs(i.w - r.sx) < 1e-3 && Math.abs(i.dp - r.sy) < 1e-3);
    })[0];
    if(same){ same.qty++; say(itemName(same) + ' — ' + same.qty + ' pcs in your warehouse', true); }
    else {
      var it = {id:'w' + Date.now(), wh:'Stock warehouse', own:true, shape:shp, h:sz, material:'', qty:1, location:'', used:0, last:Date.now()};
      if(shp === 'cyl') it.d = r.d; else { it.w = r.sx; it.dp = r.sy; }
      store.unshift(it); same = it;
      say(itemName(it) + ' saved to Stock warehouse', true);
    }
    whSave(); if(!side.hidden) sideList();
  }
  function toRule(r){
    if(!r || ruleCur()) return;
    rules.push(r); keep('ency.stockRules.v2', rules);
    say('Rule saved: ' + ruleName(r), true);
    build();
  }

  /* ---------- the warehouse panel ---------- */
  var WF = {q:'', f:'all', sort:'size', dir:1}, delAsk = null, hoverId = null;
  function sideOpen(on){
    if(on && whwOn()) whwOpen(false);
    side.hidden = !on; win.classList.toggle('wh-open', on);
    if(on) sideBuild(); else { hoverId = null; if(VIEW) VIEW.draw(); }
    whBtn.classList.toggle('on', on);
    placeFit();
  }
  function sideBuild(){
    if(offline()){
      side.innerHTML = '<div class="stk-wh-off">ENCY Clouds is not reachable, so the warehouse and your rules are not here now. The rest of the window works — the stock is made as usual.</div>';
      return;
    }
    side.innerHTML =
      '<div class="stk-wh-top"><label class="tt-search stk-wh-q">' + SEARCH + '<input id="stkQ" placeholder="Name, size or material" spellcheck="false" autocomplete="off" value="' + esc(WF.q) + '"></label>' +
        '<button class="stk-refr" data-w="refresh" title="Refresh from ENCY Clouds">' + REFRESH + '</button></div>' +
      // each filter says how many rows it gives (the search counted in)
      '<div class="stk-wh-f">' + [['all', 'All'], ['box', 'Boxes'], ['cyl', 'Bars'], ['rules', 'Rules'], ['fits', 'Fits']].map(function(f){
        return '<button class="thr-fit stk-chip' + (WF.f === f[0] ? ' on' : '') + '" data-wf="' + f[0] + '">' + f[1] + '<i data-n="' + f[0] + '"></i></button>'; }).join('') +
        '<span class="stk-wh-sort"><button class="stk-sortb" data-w="sort">' + (WF.sort === 'size' ? 'Size' : 'Last used') + '<img class="i16" src="' + A.ddchev + '" alt=""></button>' +
        '<button class="stk-ib stk-dir' + (WF.dir < 0 ? ' down' : '') + '" data-w="dir" title="' + (WF.dir > 0 ? 'Smallest first' : 'Largest first') + '">' + ARR + '</button></span></div>' +
      '<div class="stk-wh-list" id="stkWhList"></div>';
    sideList();
  }
  // a piece in proportion — its shape only (seen from the front-right, as the view); the corners on the pixel grid, so the
  // 1px edges stay sharp
  function thumb(it){
    var w = it.shape === 'box' ? it.w : it.d, d = it.shape === 'box' ? it.dp : it.d, h = it.h, m = Math.max(w + d * 0.5, h + d * 0.3);
    var k = 30 / m, W2 = w * k, D2 = d * k * 0.5, H2 = h * k, ox = 22 - (W2 + D2) / 2, oy = 14 + (H2 + D2 * 0.6) / 2;
    function px(v){ return Math.round(v - 0.5) + 0.5; }
    function pt(x, y, z){ return [px(ox + x * k + y * k * 0.5), px(oy - z * k - y * k * 0.3)].join(','); }
    var s = '<svg class="stk-th" viewBox="0 0 44 28" width="44" height="28">';
    if(it.shape === 'box'){
      s += '<path class="b" d="M' + pt(0, 0, 0) + 'L' + pt(w, 0, 0) + 'L' + pt(w, d, 0) + 'L' + pt(w, d, h) + 'L' + pt(0, d, h) + 'L' + pt(0, 0, h) + 'Z"/>' +
        '<path class="e" d="M' + pt(0, 0, h) + 'L' + pt(w, 0, h) + 'L' + pt(w, d, h) + 'M' + pt(w, 0, h) + 'L' + pt(w, 0, 0) + '"/>';
    } else {
      // its own scale: the diameter in 40px, the height with both ellipses in 26px
      var e = 0.19, kc = Math.min(40 / w, 26 / (h + w * e * 2)), cx = 22.5,
          rx = Math.max(3, Math.round(w * kc / 2)), ry = Math.max(1.5, Math.round(w * kc * e * 2) / 2), Hc = h * kc,
          top = px(14 - Hc / 2), bot = px(14 + Hc / 2);
      s += '<path class="b" d="M' + (cx - rx) + ',' + top + 'V' + bot + 'A' + rx + ',' + ry + ' 0 0 0 ' + (cx + rx) + ',' + bot + 'V' + top + 'Z"/>' +
        '<ellipse class="e t" cx="' + cx + '" cy="' + top + '" rx="' + rx + '" ry="' + ry + '"/>';
    }
    return s + '</svg>';
  }
  function sideList(){
    var list = side.querySelector('#stkWhList'); if(!list) return;
    var q = WF.q.trim().toLowerCase(), cur = S && S.kind === 'wh' ? S.wh.id : null;
    function pass(it, f){
      if(f === 'box' && it.shape !== 'box') return false;
      if(f === 'cyl' && it.shape !== 'cyl') return false;
      if(f === 'rules') return false;
      if(f === 'fits' && !(fits(it) && it.qty > 0)) return false;
      if(q && (itemName(it) + ' ' + itemSize(it) + ' ' + (it.material || '') + ' ' + (it.location || '') + ' ' + (it.wh || '') + ' ' + (it.note || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }
    var nRules = rules.filter(function(r){ return !q || ruleName(r).toLowerCase().indexOf(q) >= 0; }).length;
    side.querySelectorAll('.stk-chip i[data-n]').forEach(function(c){
      var f = c.dataset.n; c.textContent = f === 'rules' ? nRules : store.filter(function(it){ return pass(it, f); }).length + (f === 'all' ? nRules : 0); });
    var items = store.filter(function(it){ return pass(it, WF.f); }).sort(function(a, b){ return WF.dir * (WF.sort === 'size' ? itemVol(a) - itemVol(b) : (b.last || b.used || 0) - (a.last || a.used || 0)); });
    var h = '';
    if(WF.f !== 'rules'){
      if(!items.length) h += '<div class="stk-wh-none">' + (q ? 'Nothing matches “' + esc(WF.q) + '”.' : WF.f === 'fits' ? 'No piece the part goes in.' : 'No pieces yet. Save ▾ → Stock to warehouse adds this one.') + '</div>';
      items.forEach(function(it){
        var f = fits(it), dim = !f || !it.qty;
        h += '<div class="stk-it' + (dim ? ' dim' : '') + (it.id === cur ? ' sel' : '') + (delAsk === it.id ? ' ask' : '') + '" data-id="' + it.id + '"' +
          ' title="' + esc([!f ? 'The part does not go in' : !it.qty ? 'None left' : f === 'turned' ? 'The part goes in turned 90° round Z' : 'Click to take it', it.name ? itemSize(it) : '', it.wh, it.note].filter(Boolean).join('\n')) + '">' + thumb(it) +
          '<span class="stk-it-b"><span class="stk-it-n"><span>' + esc(itemName(it)) + '</span><i class="' + (it.qty ? '' : 'none') + '">' + (it.qty ? it.qty + ' pcs' : 'none left') + '</i></span>' +
          '<span class="stk-it-d">' + [it.material, it.location, it.wh !== 'Stock warehouse' ? it.wh.split(' · ')[0] : ''].filter(Boolean).map(esc).join(' · ') + '</span></span>' +
          (it.own ? (delAsk === it.id ? '<button class="stk-del-q" data-del="' + it.id + '">Remove?</button>' : '<button class="stk-ib stk-del" data-del="' + it.id + '" title="Remove from the warehouse">' + X + '</button>') : '') +
          '</div>';
      });
    }
    if(WF.f === 'all' || WF.f === 'rules'){
      h += '<div class="stk-wh-sec">Rules</div>';
      if(!rules.length) h += '<div class="stk-wh-none">None yet. Set a stock round the part, then Save ▾ → Rule from these values keeps how it is made.</div>';
      var rc = ruleCur();
      rules.forEach(function(r, i){
        if(q && ruleName(r).toLowerCase().indexOf(q) < 0) return;
        h += '<div class="stk-rule' + (r === rc ? ' sel' : '') + '" data-rule="' + i + '">' + gl(r.kind) + '<span>' + esc(ruleName(r)) + '</span>' +
          (delAsk === 'r' + i ? '<button class="stk-del-q" data-delr="' + i + '">Remove?</button>' : '<button class="stk-ib stk-del" data-delr="' + i + '" title="Remove the rule">' + X + '</button>') + '</div>';
      });
    }
    list.innerHTML = h;
  }
  side.addEventListener('input', function(e){ if(e.target.id === 'stkQ'){ WF.q = e.target.value; sideList(); } });
  side.addEventListener('keydown', function(e){ if(e.target.id === 'stkQ' && e.key === 'Escape' && WF.q){ e.preventDefault(); e.stopPropagation(); WF.q = ''; e.target.value = ''; sideList(); } });
  side.addEventListener('click', function(e){
    var t;
    if((t = e.target.closest('[data-wf]'))){ WF.f = t.dataset.wf; delAsk = null; sideBuild(); return; }
    if((t = e.target.closest('[data-w="dir"]'))){ WF.dir = -WF.dir; sideBuild(); return; }
    if((t = e.target.closest('[data-w="sort"]'))){ e.stopPropagation();
      return menu(t, [['size', 'Size'], ['last', 'Last used']].map(function(o){ return {label:o[1], cur:WF.sort === o[0], onPick:function(){ WF.sort = o[0]; sideBuild(); }}; }), 120); }
    if((t = e.target.closest('[data-w="refresh"]'))){ store = load('ency.stockWarehouse') || store; sideList(); say('The warehouse is up to date', true); return; }
    // remove: ✕, then "Remove?", then a second click
    if((t = e.target.closest('[data-del]'))){ e.stopPropagation();
      var id = t.dataset.del;
      if(delAsk !== id){ delAsk = id; sideList(); return; }
      store = store.filter(function(i){ return i.id !== id; }); delAsk = null; whSave();
      if(S.wh.id === id){ S.wh.id = null; if(S.kind === 'wh') build(); }
      sideList(); return; }
    if((t = e.target.closest('[data-delr]'))){ e.stopPropagation();
      var ri = 'r' + t.dataset.delr;
      if(delAsk !== ri){ delAsk = ri; sideList(); return; }
      rules.splice(+t.dataset.delr, 1); keep('ency.stockRules.v2', rules); delAsk = null; build(); return; }
    if((t = e.target.closest('.stk-rule'))){ if(!ensureS()) return; applyRule(rules[+t.dataset.rule]); if(!isOpen() && insOn) renderIns(); else build(); return; }
    if((t = e.target.closest('.stk-it'))){
      var it = store.filter(function(i){ return i.id === t.dataset.id; })[0];
      if(!it || !fits(it) || !it.qty) return;
      hoverId = null; take(it.id);
    }
  });
  // hover: the piece in the view, where it would stand
  side.addEventListener('mouseover', function(e){
    var t = e.target.closest('.stk-it'), id = t && !t.classList.contains('dim') ? t.dataset.id : null;
    if(id !== hoverId){ hoverId = id; if(VIEW) VIEW.draw(); }
  });
  side.addEventListener('mouseleave', function(){ if(hoverId){ hoverId = null; if(VIEW) VIEW.draw(); } });
  whBtn.addEventListener('click', function(e){ e.stopPropagation(); sideOpen(side.hidden); });
  document.addEventListener('click', function(e){ if(delAsk && !e.target.closest('[data-del],[data-delr]')){ delAsk = null; if(!side.hidden) sideList(); } });

  /* ---------- the hint: the row's label (its "i") ---------- */
  var tip = document.createElement('div'); tip.className = 'etb-tip stk-tip'; tip.hidden = true; document.body.appendChild(tip);
  var tipT = 0;
  onForm('mouseover', function(e){
    var l = e.target.closest('.stk-l'), r = l && l.textContent && l.closest('.stk-row'), t = r && TIPS[r.dataset.tip];
    clearTimeout(tipT);
    if(!t){ tip.hidden = true; return; }
    tipT = setTimeout(function(){
      tip.innerHTML = '<b>' + t[0] + '</b><span>' + t[1] + '</span>'; tip.hidden = false;
      var a = l.getBoundingClientRect(), w = (l.closest('.stpanel') || l.closest('.panel-insp') || win).getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      var x = w.left - tw - 8; if(x < 8) x = w.right + 8;
      tip.style.left = clamp(x, 8, innerWidth - tw - 8) + 'px'; tip.style.top = clamp(a.top - 4, 8, innerHeight - th - 8) + 'px';
    }, 350);
  });
  onForm('mouseleave', function(){ clearTimeout(tipT); tip.hidden = true; });

  /* ---------- open · OK · Cancel: one editing session ---------- */
  function placeFit(){
    if(!isOpen()) return;
    // the warehouse makes it wider: past the view's right edge it steps left (over the tree if it must)
    var v = vp.getBoundingClientRect();
    if(win.offsetLeft + win.offsetWidth > v.width - 8) win.style.left = Math.max(8, v.width - win.offsetWidth - 8) + 'px';
  }
  // the window edits the node's own stock (a copy — OK keeps it, Cancel drops it); a node without one starts from
  // what it inherits, else a Box round the part
  function open(row){
    node = row || sel(); if(!node) return;
    if(whwOn()) whwOpen(false);
    var h = holds(node), mine = own(node);
    isNew = !h;
    S = mine ? copy(mine) : h ? copy(h.S) : fresh();
    seedFixed(S);
    if(!h) S.kind = 'none';
    offerOff = false; note = null; delAsk = null;
    win.classList.add('open'); sideOpen(false);
    fitRows(); build(); btnSync();
    if(insOn) renderIns();
  }
  function close(){
    win.classList.remove('open'); tip.hidden = true; MENU.close(); sideOpen(false); S = null; node = null; btnSync();
    if(insOn) renderIns(); else if(VIEW) VIEW.draw();
  }
  function ok(){
    if(S.kind === 'none' || rowsEl.querySelector('.bad') || (S.kind === 'wh' && !whItem())) return;
    OWN[node.dataset.id] = copy(S);
    close();
    flashIns();
  }
  function cancel(){ close(); }   // nothing reached the project: the stock as it was
  win.addEventListener('click', function(e){
    if(e.target.closest('[data-x]')){ cancel(); return; }
    if(e.target.closest('#stkOk')){ ok(); }
  });
  document.addEventListener('keydown', function(e){
    if(!isOpen()) return;
    if(e.key === 'Escape'){
      if(document.querySelector('.dd-menu')) return;
      e.preventDefault(); e.stopPropagation(); cancel(); return;
    }
    if(e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); e.stopPropagation(); if(document.activeElement && document.activeElement.blur) document.activeElement.blur(); ok(); return; }
    if(e.key === 'Enter' && e.target.closest && e.target.closest('#stockWin input[data-k]')){ e.preventDefault(); e.target.blur(); }
  }, true);
  function btnSync(){
    var b = INSP.titleCtl.querySelector('[data-sk="wh"]'); if(b && insOn) b.classList.toggle('on', whwOn());
  }
  // another node, the Simulation tab: the window closes as Cancel
  document.addEventListener('ency:treesel', function(e){ if(isOpen() && (!e.detail || !node || e.detail.id !== node.dataset.id)) cancel(); });
  document.addEventListener('ency:mode', function(e){ if(e.detail && e.detail.sim && isOpen()) cancel(); });

  /* ---------- the view: the stock over the part, its sizes as chips (drag / wheel), where the part is pressed ---------- */
  var wpCell = document.querySelector('#filters .f-cell[title="Workpiece"]');
  if(wpCell) new MutationObserver(function(){ if(VIEW) VIEW.draw(); }).observe(wpCell, {attributes:true, attributeFilter:['class']});
  var chips = document.createElement('div'); chips.className = 'stk-chips'; vp.appendChild(chips);
  function wpColor(){
    var f = (window.ENCY_FS || []).filter(function(x){ return x.title === 'Workpiece'; })[0], c = f && f.rows.filter(function(r){ return r.k === 'color'; })[0];
    var hex = (c && c.color) || '#FFDF70';
    return [1, 3, 5].map(function(i){ return parseInt(hex.substr(i, 2), 16); }).join(',');
  }
  // what the view shows: the stock being edited (or the piece under the pointer in the warehouse); after OK — the
  // node's stock while the Workpiece filter is on
  function viewStock(){
    if(hoverId && whwOn()){ var g = copy(S || fresh()); g.kind = 'wh'; g.wh.id = hoverId; g.wh.ax = 1; g.wh.ay = 1; g.wh.az = 0; var kS = S; S = g; var gr = compute(g); S = kS; gr.ghost = true; return gr; }
    if(isOpen() && S){
      if(hoverId){ var t = copy(S); t.kind = 'wh'; t.wh.id = hoverId; t.wh.ax = 1; t.wh.ay = 1; t.wh.az = 0; var keepS = S; S = t; var r = compute(t); S = keepS; r.ghost = true; return r; }
      return compute(S);
    }
    // the inspector's Workpiece tab shows the node's stock; its chips work only while the tab's Edit is on
    if(insOn && S){ var ri = compute(S); if(ri) ri.still = !insEdit; return ri; }
    var x = holds(sel());
    if(x && wpCell && wpCell.classList.contains('on')){ var ks = S; S = x.S; var rr = compute(x.S); S = ks; rr.still = true; return rr; }
    return null;
  }
  function paintStock(ctx, P, V){
    var r = viewStock();
    chips.innerHTML = '';
    if(!r) return;
    var col = wpColor(), live = !r.still;
    function rgba(a){ return 'rgba(' + col + ',' + a + ')'; }
    function line(a, b, al, dash){ ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = rgba(al); ctx.setLineDash(dash ? [3, 3] : []); ctx.stroke(); }
    var o = P([0, 0, 0]);
    function facing(n){ return P(n)[2] - o[2]; }
    ctx.save(); ctx.lineWidth = 1;
    var A0 = (r.ang || 0) * Math.PI / 180, ca = Math.cos(A0), sa = Math.sin(A0);
    function W(x, y, z){ return [ca * x - sa * y, sa * x + ca * y, z]; }   // the stock's turned frame → the part's
    var dimsAt = [];
    if(r.shape === 'box'){
      var hx = r.sx / 2, hy = r.sy / 2;
      var bot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function(q){ return W(r.cx + q[0] * hx, r.cy + q[1] * hy, r.z0); });
      var top = bot.map(function(p){ return [p[0], p[1], r.z1]; });
      var faces = [
        {n:W(0, 0, 1), v:top}, {n:W(0, 0, -1), v:bot},
        {n:W(0, -1, 0), v:[bot[0], bot[1], top[1], top[0]]}, {n:W(1, 0, 0), v:[bot[1], bot[2], top[2], top[1]]},
        {n:W(0, 1, 0), v:[bot[2], bot[3], top[3], top[2]]}, {n:W(-1, 0, 0), v:[bot[3], bot[0], top[0], top[3]]}
      ];
      faces.forEach(function(f){
        f.front = facing(f.n) > 1e-6;
        if(!f.front) return;
        ctx.beginPath(); f.v.forEach(function(p, i){ var q = P(p); if(i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath();
        ctx.fillStyle = rgba(r.ghost ? 0.05 : 0.08); ctx.fill();
      });
      // edges: shared by a front face — solid; both faces at the back — dashed, faint
      var E = [[0, 1, 0, 2], [1, 2, 0, 3], [2, 3, 0, 4], [3, 0, 0, 5]], al = r.ghost ? 0.5 : 0.9;
      function edge(a, b, f1, f2){ var fr = faces[f1].front || faces[f2].front; line(P(a), P(b), fr ? al : al * 0.4, !fr); }
      E.forEach(function(e){ edge(top[e[0]], top[e[1]], 0, e[3]); edge(bot[e[0]], bot[e[1]], 1, e[3]); });
      [[0, 2, 5], [1, 2, 3], [2, 3, 4], [3, 4, 5]].forEach(function(e){ edge(bot[e[0]], top[e[0]], e[1], e[2]); });
      // the chips sit on the nearest bottom edge along X, along Y, and the vertical edge furthest right
      function near(list){ var b = null; list.forEach(function(p){ var m = P([(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, (p[0][2] + p[1][2]) / 2]); if(!b || m[2] > b.m[2]) b = {m:m, p:p}; }); return b; }
      var ex = near([[bot[0], bot[1]], [bot[3], bot[2]]]), ey = near([[bot[1], bot[2]], [bot[0], bot[3]]]);
      var vz = null; bot.forEach(function(p, i){ var q = P(p), t = P(top[i]); if(!vz || q[0] + t[0] > vz.x){ vz = {x:q[0] + t[0], m:[(q[0] + t[0]) / 2, (q[1] + t[1]) / 2]}; } });
      dimsAt = [{ax:'x', at:ex.m, v:r.sx, dy:14}, {ax:'y', at:ey.m, v:r.sy, dy:14}, {ax:'z', at:vz.m, v:r.sz, dx:16}];
    } else if(r.shape === 'cyl' || r.shape === 'tube'){
      var N = 72, R = r.d / 2, ring = function(z, rad){ var a = []; for(var i = 0; i <= N; i++){ var t = i / N * Math.PI * 2; a.push([r.cx + rad * Math.cos(t), r.cy + rad * Math.sin(t), z]); } return a; };
      var tp = ring(r.z1, R), bt = ring(r.z0, R), al2 = r.ghost ? 0.5 : 0.9, upv = facing([0, 0, 1]) > 0;
      ctx.beginPath(); tp.forEach(function(p, i){ var q = P(p); if(i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.fillStyle = rgba(r.ghost ? 0.05 : 0.08); ctx.fill();
      for(var i = 0; i < N; i++){
        var mid = (i + 0.5) / N * Math.PI * 2, fr = facing([Math.cos(mid), Math.sin(mid), 0]) > 0;
        line(P(tp[i]), P(tp[i + 1]), upv || fr ? al2 : al2 * 0.4, !(upv || fr));
        line(P(bt[i]), P(bt[i + 1]), !upv || fr ? al2 : al2 * 0.4, !(!upv || fr));
      }
      // the silhouettes: where the side turns away
      var best = [], prevF = null;
      for(var j = 0; j <= N; j++){ var tt = j / N * Math.PI * 2, f = facing([Math.cos(tt), Math.sin(tt), 0]) > 0; if(prevF !== null && f !== prevF) best.push(j); prevF = f; }
      best.forEach(function(j){ line(P(bt[j]), P(tp[j]), al2); });
      if(r.hole){ var hr = ring(r.z1, r.hole / 2); for(var m = 0; m < N; m++) line(P(hr[m]), P(hr[m + 1]), al2 * 0.8); }
      var rx = null; tp.forEach(function(p){ var q = P(p); if(!rx || q[0] > rx[0]) rx = q; });
      var lx = null; bt.forEach(function(p){ var q = P(p); if(!lx || q[0] > lx[0]) lx = q; });
      dimsAt = [{ax:'d', at:[rx[0], rx[1]], v:r.d, dx:16, dy:-10}, {ax:'z', at:[(rx[0] + lx[0]) / 2, (rx[1] + lx[1]) / 2], v:r.sz, dx:16}];
    } else {
      // casting / the previous operation: the part's shape grown by the offset (previous — dashed: a reference)
      var G = V.G, off = r.off, rb = G.R0 + off, rt = V.bossR(G.H) + off, Lb = V.stadiumLen(rb), Lt = V.stadiumLen(rt), NN = 72, B = [], T = [];
      for(var u = 0; u < NN; u++){ B.push(V.stadiumAt(Lb * u / NN, rb)); T.push(V.stadiumAt(Lt * u / NN, rt)); }
      var dash = r.shape === 'ref', al3 = 0.85;
      for(var w = 0; w < NN; w++){
        var a = B[w], b = B[(w + 1) % NN], fa = facing([(a.nx + b.nx) / 2, (a.ny + b.ny) / 2, 0]);
        if(fa > 0){
          var t1 = T[w], t2 = T[(w + 1) % NN];
          ctx.beginPath(); [[a.x, a.y, r.z0], [b.x, b.y, r.z0], [t2.x, t2.y, r.z1], [t1.x, t1.y, r.z1]].forEach(function(p, i){ var q = P(p); if(i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
          ctx.closePath(); ctx.fillStyle = rgba(0.06); ctx.fill();
        }
        line(P([T[w].x, T[w].y, r.z1]), P([T[(w + 1) % NN].x, T[(w + 1) % NN].y, r.z1]), al3, dash);
        line(P([a.x, a.y, r.z0]), P([b.x, b.y, r.z0]), fa > 0 ? al3 * 0.7 : al3 * 0.3, dash || fa <= 0);
      }
      var rm = null; T.forEach(function(p){ var q = P([p.x, p.y, r.z1]); if(!rm || q[0] > rm[0]) rm = q; });
      dimsAt = [{ax:'off', at:rm, v:off, dx:16}];
    }
    ctx.restore();
    if(!live || r.ghost) return;
    // the chips: a size (drag / wheel changes it), the side the part is pressed to (a click moves it)
    var h = '';
    dimsAt.forEach(function(d){
      var lab = d.ax === 'off' ? '+' + show(d.v) : (d.ax === 'd' ? 'Ø ' : d.ax.toUpperCase() + ' ') + show(d.v);
      var drv = driver(d.ax);
      h += '<span class="stk-chip3' + (drv ? '' : ' ro') + '" data-ax="' + d.ax + '" style="left:' + Math.round(d.at[0] + (d.dx || 0)) + 'px;top:' + Math.round(d.at[1] + (d.dy || 0)) + 'px"' +
        ' title="' + esc(drv ? drv.t + ' — drag or wheel' : 'Taken from the warehouse') + '">' + lab + (U === 'in' ? '"' : '') + anchorChip(d.ax) + '</span>';
    });
    chips.innerHTML = h;
  }
  if(VIEW) VIEW.layers.push(paintStock);
  // what a size chip drives: a key and a factor (a side offset grows the size twice)
  function driver(ax){
    var k = S && S.kind; if(!k) return null;
    var o = k === 'box' && S.box.offs === 'all' ? 'box.all' : 'box.side';
    var M = {
      box:{x:[o, 0.5, 'Side offset'], y:[o, 0.5, 'Side offset'], z:[k === 'box' && S.box.offs === 'all' ? 'box.all' : 'box.top', 1, 'Top offset']},
      bar:{d:['bar.side', 0.5, 'Side offset'], z:['bar.top', 1, 'Top offset']},
      plate:{x:['plate.saw', 0.5, 'Saw offset'], y:['plate.saw', 0.5, 'Saw offset'], z:['plate.thick', 1, 'Thickness']},
      cast:{off:['cast.off', 1, 'Casting offset']},
      fbox:{x:['fbox.sx', 1, 'X'], y:['fbox.sy', 1, 'Y'], z:['fbox.sz', 1, 'Z']},
      fbar:{d:['fbar.d', 1, 'Diameter'], z:['fbar.len', 1, 'Length']},
      ftube:{d:['ftube.d', 1, 'Diameter'], z:['ftube.len', 1, 'Length']},
      pstock:{off:['pstock.off', 1, 'Offset']}, presult:{off:['presult.off', 1, 'Offset']}
    }[k];
    var m = M && M[ax]; return m ? {k:m[0], f:m[1], t:m[2]} : null;
  }
  // the anchor: one per axis where the part is pressed — low / center / high
  function anchorChip(ax){
    var k = S && S.kind, o = k && S[k];
    if(!o || !/^(plate|fbox|fbar|ftube|wh)$/.test(k)) return '';
    var box = k === 'plate' || k === 'fbox' || (k === 'wh' && whItem() && whItem().shape === 'box');
    var a = ax === 'x' && box ? ['left', 'center', 'right'][o.ax] : ax === 'y' && box ? ['back', 'center', 'front'][o.ay] : ax === 'z' ? ['top', 'center', 'bottom'][o.az] : '';
    return a ? '<b class="stk-anc" data-anc="' + ax + '" title="Where the part is pressed — click: low → center → high">' + a + '</b>' : '';
  }
  // a size's change: a side offset moves both sides (half), thickness walks the plate row
  function nudge(ax, delta){
    var d = driver(ax); if(!d) return;
    if(d.k === 'plate.thick'){
      var p = S.plate, need = PART.h + (p.az === 2 ? p.bottom : p.az === 1 ? 0 : p.top), cur = p.thick === 'auto' ? autoThick(need) : +p.thick;
      var row = STD.plate, i = row.indexOf(cur); if(i < 0) i = row.filter(function(t){ return t < cur; }).length - (delta > 0 ? 1 : 0);
      i = clamp(i + (delta > 0 ? 1 : -1), 0, row.length - 1);
      p.thick = String(row[i]); build(); return;
    }
    var v = Math.max(0, (getKey(d.k) || 0) + delta * d.f);
    var st = INCH ? ui(0.005) : 0.1; v = Math.round(v / st) * st;
    setKey(d.k, v); build();
  }
  chips.addEventListener('click', function(e){
    var a = e.target.closest('[data-anc]'); if(!a) return;
    e.stopPropagation();
    var k = S.kind, o = S[k], ax = a.dataset.anc;
    var cell = document.createElement('i');
    if(ax === 'z') cell.dataset.posz = String((o.az + 1) % 3);
    else cell.dataset.pos = ax === 'x' ? ((o.ax + 1) % 3) + ',' + o.ay : o.ax + ',' + ((o.ay + 1) % 3);
    pos(cell);
  });
  chips.addEventListener('wheel', function(e){
    var c = e.target.closest('.stk-chip3:not(.ro)'); if(!c || e.target.closest('[data-anc]')) return;
    e.preventDefault();
    var st = (INCH ? ui(0.01) : 1) * (e.shiftKey ? 0.1 : 1) * 2;   // a size: both sides of a side offset
    nudge(c.dataset.ax, e.deltaY < 0 ? st : -st);
  }, {passive:false});
  chips.addEventListener('pointerdown', function(e){
    var c = e.target.closest('.stk-chip3:not(.ro)'); if(!c || e.button !== 0 || e.target.closest('[data-anc]')) return;
    e.preventDefault(); e.stopPropagation();
    var ax = c.dataset.ax, x0 = e.clientX, y0 = e.clientY, acc = 0, st = INCH ? ui(0.01) : 0.5;
    document.body.classList.add('stk-dragging');
    function mv(ev){
      // right / up grows it; 4px a step
      var px = (ev.clientX - x0) - (ev.clientY - y0), n = Math.trunc(px / 4) - acc;
      if(n){ acc += n; nudge(ax, n * st * (ax === 'z' && driver(ax) && driver(ax).k === 'plate.thick' ? 1 : 2)); }
    }
    function up(){ document.body.classList.remove('stk-dragging'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });

  /* ---------- the inspector's Workpiece tab: the stock's name and the button that opens this window ---------- */
  /* ---------- the warehouse window: the inspector's way to the warehouse — the same list as the Stock window's side
     panel (the panel moves in), at the view's bottom-left, next to the inspector; a click takes the piece for the
     inspector's node at once ---------- */
  var whw = document.createElement('div');
  whw.className = 'stpanel arw stk stk-whw'; whw.id = 'stockWh';
  whw.setAttribute('role', 'dialog'); whw.setAttribute('aria-label', 'Stock warehouse');
  whw.innerHTML = '<div class="arw-head"><span class="arw-title">Stock warehouse</span>' +
    '<button class="arw-close" data-x title="Close (Esc)">' + X + '</button></div><div class="stk-whw-b"></div>';
  vp.appendChild(whw);
  dragBy(whw);
  function whwOn(){ return whw.classList.contains('open'); }
  // opposite the button that opens it: its head level with the button, beside the inspector (right of it — left of
  // it when the inspector sits at the window's right edge); a short view moves it up as much as it must
  function whwPlace(){
    var b = INSP.titleCtl.querySelector('[data-sk="wh"]'), pan = b && b.closest('.panel-insp');
    if(!b) return;
    var v = vp.getBoundingClientRect(), br = b.getBoundingClientRect(), pr = (pan || b).getBoundingClientRect(), w = whw.offsetWidth, h = whw.offsetHeight;
    var x = pr.right + 8 - v.left;
    if(x + w > v.width - 8) x = pr.left - 8 - w - v.left;
    var y = br.top + (br.height - 20) / 2 - 8 - v.top;   // the head's 20px row (8px in) centred on the button
    whw.style.left = clamp(x, 8, v.width - w - 8) + 'px';
    whw.style.top = clamp(y, 8, v.height - h - 8) + 'px';
    whw.style.bottom = 'auto';
  }
  function whwOpen(on){
    if(on){
      if(isOpen()) cancel();
      whw.querySelector('.stk-whw-b').appendChild(side); side.hidden = false;
      whw.classList.add('open'); sideBuild(); whwPlace();
    } else {
      whw.classList.remove('open'); hoverId = null; delAsk = null;
      win.querySelector('.stk-cols').appendChild(side); side.hidden = true;
    }
    btnSync(); if(VIEW) VIEW.draw();
  }
  whw.addEventListener('click', function(e){ if(e.target.closest('[data-x]')) whwOpen(false); });
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape' || !whwOn() || isOpen() || document.querySelector('.dd-menu')) return;
    if(e.target && e.target.id === 'stkQ' && WF.q) return;
    e.preventDefault(); e.stopPropagation(); whwOpen(false);
  }, true);
  document.addEventListener('ency:mode', function(e){ if(e.detail && e.detail.sim && whwOn()) whwOpen(false); });

  /* =====================================================================================
     the inspector's Workpiece tab — the node's one stock (ENCY: a part's, else its setup's, else the machine's):
     - its own: the head (kind · name, Edit, ⋯), the parameters read-only until Edit is on — then they change in
       place, the 3D chips too; Part / Stock at the bottom
     - inherited: the same, read-only, "from Setup 2", and Own stock (a copy to change for this node)
     - none: an empty state — what a stock here does, Round the part / From warehouse
     The title row: the warehouse (its window opposite the button)
     ===================================================================================== */
  var insOn = false, insNode = null, insEdit = false, insNoteT = 0;
  var POP = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h4v4M13.5 2.5L8 8M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3"/></svg>';
  var MORE = '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><circle cx="4" cy="8" r="1.1"/><circle cx="8" cy="8" r="1.1"/><circle cx="12" cy="8" r="1.1"/></svg>';
  function isOp(row){ return row && row.dataset.type === 'operation'; }
  function kindWord(row){ return row && row.dataset.type || 'setup'; }
  // what a stock set here reaches: the machine's — every setup and part without its own; a setup's — its parts
  function reach(row){
    var t = kindWord(row);
    return t === 'machine' ? 'Setups and parts without their own take it.' : t === 'setup' ? 'Its parts take it unless they have their own.' :
      t === 'part' ? 'The stock this part is machined from.' : 'The stock this operation starts from.';
  }
  function renderIns(){
    if(!insOn) return;
    INSP.titleCtl.innerHTML =
      '<button class="tact ticn' + (whwOn() ? ' on' : '') + '" data-sk="wh" title="Stock warehouse — take a piece for this ' + esc(kindWord(insNode)) + '">' + gl('wh') + '</button>';
    var mine = own(insNode), h = holds(insNode), win_ = isOpen();
    if(!win_) S = h ? h.S : null;
    if(!mine) insEdit = false;
    var head = '', body = '';
    if(win_){
      head = '<div class="stk-head">' + gl(S.kind) + '<span class="stk-hn">' + esc(nameOf(S)) + '</span><span class="stk-from">in the Stock window</span></div>';
    } else if(mine){
      head = '<div class="stk-head">' + gl(S.kind) + '<span class="stk-hn">' + esc(nameOf(S)) + '</span><span class="stk-note"></span>' +
        '<button class="rowbtn' + (insEdit ? ' on' : '') + '" data-sk="edit" title="' + (insEdit ? 'Done' : 'Edit the stock') + '">' + INSP.SVG.edit + '</button>' +
        '<button class="rowbtn" data-sk="more" title="More">' + MORE + '</button></div>';
    } else if(h){
      head = '<div class="stk-head">' + gl(S.kind) + '<span class="stk-hn">' + esc(nameOf(S)) + '</span>' +
        '<span class="stk-from" title="Set on ' + esc(rowName(h.from)) + ' — this ' + kindWord(insNode) + ' takes it">from ' + esc(rowName(h.from)) + '</span>' +
        '<button class="stk-hb" data-sk="own" title="A stock of this ' + kindWord(insNode) + '\'s own — starts as a copy of ' + esc(rowName(h.from)) + '\'s">Own stock</button></div>';
    } else if(isOp(insNode)){
      head = '<div class="stk-head">' + gl('presult') + '<span class="stk-hn">Previous operation\'s result</span><span class="stk-from">default</span>' +
        '<button class="stk-hb" data-sk="own" title="A stock of this operation\'s own">Own stock</button></div>';
    }
    // the window open on an empty stock: the choice is there, the tab only says so
    if(S && !(win_ && S.kind === 'none')) body = '<div class="line stk-ins-div"></div><div class="stk-rows"></div><div class="line stk-ins-div"></div><div class="stk-sum"></div>';
    else if(!S && !isOp(insNode)) body =
      // nothing up the tree: the empty state — what a stock set here does, and the two ways to make one
      '<div class="stk-empty-st">' + gl('stock') + '<b>No stock yet</b><span>' + reach(insNode) + '</span>' +
        '<div class="stk-empty-b"><button class="stk-tile" data-sk="new">' + gl('box') + '<span>Round the part</span></button>' +
        '<button class="stk-tile" data-sk="whs">' + gl('wh') + '<span>From warehouse</span></button></div></div>';
    INSP.irows.innerHTML = '<div class="stk-ins' + (win_ || insEdit ? '' : ' ro') + '">' + head + body + '</div>';
    if(S){ node = win_ ? node : insNode; build(); } else if(VIEW) VIEW.draw();
  }
  // the head's name follows the values as they are typed
  function insListSync(){
    var n = insOn && INSP.irows.querySelector('.stk-head .stk-hn'); if(!n || !S) return;
    n.textContent = nameOf(S); var g = n.previousElementSibling; if(g) g.outerHTML = gl(S.kind);
  }
  function flashIns(){ var r = insOn && INSP.irows.querySelector('.stk-head'); if(r){ r.classList.remove('nt-flash'); void r.offsetWidth; r.classList.add('nt-flash'); } }
  // what Save did: a moment in the head, green
  function insSay(t){
    var u = insOn && INSP.irows.querySelector('.stk-head .stk-note'); if(!u) return;
    clearTimeout(insNoteT); u.textContent = t; u.title = t;
    insNoteT = setTimeout(function(){ if(document.body.contains(u)){ u.textContent = ''; u.title = ''; } }, 3500);
  }
  function setEdit(on){ insEdit = !!on; renderIns(); if(!on) flashIns(); }
  function moreMenu(b){
    var mine = own(insNode); if(!mine) return;
    var keepS = S; S = mine;
    var r = compute(mine), shp = r.shape === 'box' ? 'box' : r.shape === 'cyl' ? 'cyl' : null, rl = ruleOf(mine), rc = ruleCur();
    S = keepS;
    var up = (function(){ for(var x = parentRow(insNode); x; x = parentRow(x)) if(OWN[x.dataset.id]) return x; return null; })();
    MENU.show(b.getBoundingClientRect(), [
      {label:'Open in the Stock window', icon:POP, onPick:function(){ insEdit = false; open(insNode); }},
      {sep:true},
      {label:'Stock to warehouse', icon:gl('wh'), dis:!shp || offline(), title:!shp ? 'Only a box or a bar goes to the warehouse' : '', onPick:function(){ toWarehouse(r, shp); }},
      {label:'Rule from these values', icon:gl('rule'), dis:!rl || !!rc || offline(), title:!rl ? 'A rule keeps how a stock round the part is made' : rc ? 'This rule is saved already' : '',
        onPick:function(){ var k = S; S = mine; toRule(rl); S = k; renderIns(); }},
      {sep:true},
      {label:up ? 'Remove — take ' + rowName(up) + '\'s' : 'Remove the stock', danger:true, onPick:function(){
        delete OWN[insNode.dataset.id]; insEdit = false; renderIns(); }}
    ], b, 220);
  }
  // the head's and the empty state's buttons (capture: before app.js's handlers on #irows)
  INSP.irows.addEventListener('click', function(e){
    var b = insOn && e.target.closest('[data-sk]'); if(!b) return;
    e.stopPropagation();
    var k = b.dataset.sk;
    if(k === 'edit') return setEdit(!insEdit);
    if(k === 'more') return moreMenu(b);
    if(k === 'own' || k === 'new'){ ensureS(); renderIns(); flashIns(); return; }
    if(k === 'whs'){ whwOpen(true); return; }
  }, true);
  // Esc leaves editing (the window and the warehouse take theirs first)
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape' || !insOn || !insEdit || isOpen() || whwOn() || document.querySelector('.dd-menu')) return;
    if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.closest('.stk-ins')){ e.target.blur(); }
    e.preventDefault(); setEdit(false);
  });
  // the title row: the warehouse
  INSP.titleCtl.addEventListener('click', function(e){
    var b = insOn && e.target.closest('[data-sk="wh"]'); if(!b) return;
    e.stopPropagation(); whwOpen(!whwOn());
  }, true);
  window.ENCY_PICKERS = window.ENCY_PICKERS || {};
  window.ENCY_PICKERS.stock = function(){ if(isOpen()) cancel(); else open(sel()); };
  window.ENCY_STOCK = {
    // app.js: the Workpiece tab renders here
    render:function(row){
      var was = insNode; insNode = row || null; insOn = true;
      if(was !== insNode){ insEdit = false; if(isOpen()) cancel(); }
      renderIns();
    },
    rendered:function(isWp){ if(isWp) return; if(whwOn()) whwOpen(false); if(insOn){ insOn = false; insEdit = false; if(!isOpen()) S = null; if(VIEW) VIEW.draw(); } },
    open:open
  };

  // the project's stocks to start with, as ENCY places them: Setup 2 has one (its part takes it), Setup 3's part has
  // its own; Setup 1, its part and the machine have none — the empty state
  (function(){
    var s2 = tree.querySelector('.trow[data-id="setup2"]'), p4 = tree.querySelector('.trow[data-id="part4"]');
    var b = fresh(); seedFixed(b); b.kind = 'plate';
    var c = fresh(); seedFixed(c); c.kind = 'bar';
    if(s2) OWN.setup2 = b;
    if(p4) OWN.part4 = c;
  })();

  // ?stock=open (&units=in) — selects Setup 1, opens its Workpiece tab and this window (for review links);
  // ?stock=warehouse — with the warehouse panel; ?stock=<kind> — on that kind
  var q = /[?&]stock=(\w+)/.exec(location.search);
  if(q) setTimeout(function(){
    var r = tree.querySelector('.trow[data-type="setup"]'); if(!r) return;
    r.click();
    setTimeout(function(){
      var t = document.querySelector('#railTabs .rbtn[data-tab="Workpiece"]'); if(t) t.click();
      setTimeout(function(){
        // ?stock=empty — the empty state and the warehouse window, no Stock window
        if(q[1] === 'empty'){ whwOpen(true); return; }
        open(r);
        if(KINDS[q[1]]){ seedFixed(S); S.kind = q[1]; if(q[1] === 'wh'){ takeSmallest(); sideOpen(true); } build(); }
        if(q[1] === 'warehouse') sideOpen(true);
      }, 60);
    }, 60);
  }, 300);
})();
