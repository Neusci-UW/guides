/* Pictures: a still drawing of the point a guide has just made. A page puts
     <figure class="pic"><svg data-pic="name"></svg></figure>
   where the picture belongs and loads this file after guide.js; the drawing, its size and its description are
   here, by name. Their looks are in guide.css (.pic). In a label, _x and _{xyz} are subscripts and ^{xyz}
   superscripts. One color per quantity: what is accent in the drawing is accent in its labels. */
'use strict';
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const f1 = v => (+v).toFixed(1);
  const rng = seed => () => {            // the same numbers every time, so a picture never changes between visits
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const gauss = r => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  const lsq = P => {                     // the line of best fit through [x, y] points: [intercept, slope]
    const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n;
    const b = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / P.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    return [my - b * mx, b];
  };

  function kit(svg) {
    const el = (tag, at) => {
      const e = document.createElementNS(NS, tag);
      for (const a in at) e.setAttribute(a, at[a]);
      svg.append(e);
      return e;
    };
    const k = {
      el,
      p: (d, c = 'w') => el('path', {d, class: c}),
      r: (x, y, w, h, c = 'box', rx = 0) => el('rect', {x, y, width: w, height: h, rx, class: c}),
      c: (x, y, r = 3, c = 'fi') => el('circle', {cx: x, cy: y, r, class: c}),
      // s: a string, or parts that are each a string or [string, class]
      t(x, y, s, c = '', anchor = 'middle') {
        const t = el('text', {x, y, class: c, 'text-anchor': anchor});
        let shift = 0;
        for (const part of Array.isArray(s) ? s : [s]) {
          const [str, cls] = Array.isArray(part) ? part : [part, ''];
          for (const m of String(str).matchAll(/([_^])(\{[^}]*\}|.)|([^_^]+)/g)) {
            const sp = document.createElementNS(NS, 'tspan');
            if (cls) sp.setAttribute('class', cls);
            if (m[3] != null) {
              sp.textContent = m[3];
              if (shift) { sp.setAttribute('dy', -shift); shift = 0; }
            } else {
              const d = m[1] === '_' ? 3 : -4;
              sp.textContent = m[2].replace(/[{}]/g, '');
              sp.setAttribute('dy', d - shift); sp.setAttribute('font-size', '78%');
              shift = d;
            }
            t.append(sp);
          }
        }
        return t;
      },
      arrow(x0, y0, x1, y1, c = 'w', h = 6) {
        const a = Math.atan2(y1 - y0, x1 - x0), w = 0.5;
        return k.p(`M${f1(x0)} ${f1(y0)} L${f1(x1)} ${f1(y1)} M${f1(x1 - h * Math.cos(a - w))} ${f1(y1 - h * Math.sin(a - w))}` +
          ` L${f1(x1)} ${f1(y1)} L${f1(x1 - h * Math.cos(a + w))} ${f1(y1 - h * Math.sin(a + w))}`, c);
      },
      // a resistor or a capacitor between two points, left to right or top to bottom, wired to both
      res(x0, y0, x1, y1, c = 'p') {
        const hz = y0 === y1, L = hz ? x1 - x0 : y1 - y0, a = (L - 42) / 2;
        const pt = (s, o) => hz ? `${x0 + s} ${y0 + o}` : `${x0 + o} ${y0 + s}`;
        k.p(`M${pt(0, 0)} L${pt(a, 0)} M${pt(L - a, 0)} L${pt(L, 0)}`);
        let d = `M${pt(a, 0)}`;
        for (let i = 0; i < 6; i++) d += ` L${pt(a + 3.5 + i * 7, i % 2 ? 7 : -7)}`;
        return k.p(d + ` L${pt(L - a, 0)}`, c);
      },
      cap(x0, y0, x1, y1, c = 'q') {
        const hz = y0 === y1, L = hz ? x1 - x0 : y1 - y0, m = L / 2;
        const pt = (s, o) => hz ? `${x0 + s} ${y0 + o}` : `${x0 + o} ${y0 + s}`;
        k.p(`M${pt(0, 0)} L${pt(m - 4, 0)} M${pt(m + 4, 0)} L${pt(L, 0)}`);
        return k.p(`M${pt(m - 4, -13)} L${pt(m - 4, 13)} M${pt(m + 4, -13)} L${pt(m + 4, 13)}`, c);
      },
      gnd: (x, y) => k.p(`M${x} ${y} v6 M${x - 10} ${y + 6} h20 M${x - 6} ${y + 10} h12 M${x - 2} ${y + 14} h4`),
      // a part pushed into two holes of a breadboard
      part(x0, y0, x1, y1, kind) {
        k.p(`M${x0} ${y0} L${x1} ${y1}`); k.c(x0, y0, 2.6); k.c(x1, y1, 2.6);
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, a = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
        return kind === 'R'
          ? el('rect', {x: mx - 11, y: my - 4.5, width: 22, height: 9, rx: 3, class: 'p body', transform: `rotate(${f1(a)} ${f1(mx)} ${f1(my)})`})
          : el('circle', {cx: mx, cy: my, r: 6, class: 'q body'});
      },
      map: (box, xr, yr) => ({
        x: v => box.x + (v - xr[0]) / (xr[1] - xr[0]) * box.w,
        y: v => box.y + box.h - (v - yr[0]) / (yr[1] - yr[0]) * box.h}),
      // a function drawn into a box {x, y, w, h}; xr and yr are the data's [lo, hi]
      fn(box, xr, yr, f, c = 'tr', n = 240) {
        const m = k.map(box, xr, yr);
        let d = '';
        for (let i = 0; i <= n; i++) {
          const x = xr[0] + (xr[1] - xr[0]) * i / n;
          d += (i ? 'L' : 'M') + f1(m.x(x)) + ' ' + f1(m.y(f(x)));
        }
        return k.p(d, c);
      },
      pts: (P, c = 'tr') => k.p(P.map((q, i) => (i ? 'L' : 'M') + f1(q[0]) + ' ' + f1(q[1])).join(''), c),
    };
    return k;
  }

  // name: [width, height, what it shows (read aloud), how to draw it]
  const PICS = {
    /* ---- Electricity basics ---- */
    'e-junction': [640, 240, 'A membrane as a resistor and a capacitor side by side. The current that arrives splits between them, and the same current leaves.', k => {
      k.r(130, 100, 360, 60, 'fm', 6);
      k.t(140, 62, 'Intracellular', 'mu', 'start'); k.t(140, 206, 'Extracellular', 'mu', 'start');
      k.t(482, 134, 'membrane', 'mu sm', 'end');
      k.p('M300 22 V70 M240 70 H360 M240 190 H360 M300 190 V220');
      k.res(240, 70, 240, 190); k.cap(360, 70, 360, 190);
      k.c(300, 70); k.c(300, 190); k.gnd(300, 220);
      k.arrow(312, 28, 312, 58); k.t(320, 47, [['I', 'b'], ' = 100 pA'], '', 'start');
      k.arrow(226, 76, 226, 97, 'p'); k.t(218, 91, 'I_R = 70 pA', 'ac', 'end');
      k.arrow(374, 76, 374, 97, 'q'); k.t(382, 91, 'I_C = 30 pA', 'di', 'start');
      k.t(224, 127, 'R_m', '', 'end'); k.t(224, 141, 'channels', 'mu sm', 'end');
      k.t(378, 127, 'C_m', '', 'start'); k.t(378, 141, 'bilayer', 'mu sm', 'start');
      k.arrow(312, 195, 312, 215); k.t(320, 210, [['I', 'b'], ' = 100 pA'], '', 'start');
      k.t(565, 118, [['I', 'b'], ' = ', ['I_R', 'ac b'], ' + ', ['I_C', 'di b']], 'lg');
      k.t(565, 142, ['100 = ', ['70', 'ac'], ' + ', ['30', 'di'], ' pA']);
    }],
    'e-voltage': [640, 172, 'A meter with one lead in the cell and the other in the fluid around it reads the membrane potential, minus 70 millivolts.', k => {
      k.r(40, 34, 360, 120, 'fm', 10);
      k.r(150, 66, 150, 66, 'box', 33);
      k.t(52, 146, 'Extracellular: the reference, 0 mV', 'mu sm', 'start');
      k.t(225, 116, 'Intracellular', 'mu sm');
      k.p('M225 94 V14 H530 V62', 'p'); k.p('M350 74 V24 H480 V62');
      k.c(225, 94, 3.5, 'fac'); k.c(350, 74, 3.5);
      k.r(450, 62, 140, 44, 'box', 6);
      k.t(520, 89, [['V_m', 'b'], ' = −70 mV'], 'lg');
      k.t(520, 126, 'the intracellular side,', 'mu sm'); k.t(520, 140, 'relative to the extracellular', 'mu sm');
    }],
    'e-ohm': [640, 204, 'Current against voltage for two resistors: twice the voltage sends twice the current, and twice the resistance lets half as much through.', k => {
      const X = v => 90 + v * 60, Y = i => 170 - i * 60;
      k.p('M90 20 V170 H240', 'm');
      k.p(`M90 170 L${X(2.5)} ${Y(2.5)}`, 'p'); k.p(`M90 170 L${X(2.5)} ${Y(1.25)}`, 'q');
      k.p(`M${X(1)} 170 V${Y(1)} H90 M${X(2)} 170 V${Y(2)} H90 M90 ${Y(0.5)} H${X(1)}`, 'm thin dash');
      k.c(X(1), Y(1), 3.5, 'fac'); k.c(X(2), Y(2), 3.5, 'fac'); k.c(X(1), Y(0.5), 3.5, 'fdi');
      k.t(X(1), 186, 'V', 'mu'); k.t(X(2), 186, '2V', 'mu');
      k.t(82, Y(1) + 4, 'I', 'mu', 'end'); k.t(82, Y(2) + 4, '2I', 'mu', 'end'); k.t(82, Y(0.5) + 4, '½I', 'mu', 'end');
      k.t(246, 174, 'voltage', 'mu sm', 'start'); k.t(90, 12, 'current', 'mu sm');
      k.t(X(2.5) + 6, Y(2.5) + 4, 'R', 'ac b', 'start'); k.t(X(2.5) + 6, Y(1.25) + 4, '2R', 'di b', 'start');
      k.t(330, 70, 'Twice the voltage across the same resistor:', '', 'start'); k.t(330, 88, 'twice the current', 'ac b', 'start');
      k.t(330, 126, 'Twice the resistance at the same voltage:', '', 'start'); k.t(330, 144, 'half the current', 'di b', 'start');
    }],
    'e-cap': [640, 176, 'A capacitor, with positive charge on one plate and negative on the other, beside a membrane: the bilayer is the insulator and the fluid on each side is a plate.', k => {
      k.t(40, 22, 'A CAPACITOR', 'hd', 'start'); k.t(360, 22, 'A MEMBRANE', 'hd', 'start');
      k.p('M50 92 H152 M176 92 H280'); k.p('M152 52 V132 M176 52 V132', 'q thick');
      for (const y of [68, 86, 106, 124]) { k.t(140, y, '+', 'di b'); k.t(189, y, '−', 'di b'); }
      k.arrow(72, 76, 112, 76); k.t(92, 68, 'I'); k.arrow(216, 76, 256, 76); k.t(236, 68, 'I');
      k.t(164, 158, 'no charge crosses the gap', 'mu sm');
      k.r(360, 74, 240, 36, 'fq', 4);
      for (let x = 368; x <= 592; x += 14) { k.c(x, 78, 4, 'fsu'); k.c(x, 106, 4, 'fsu'); }
      k.t(480, 95.5, 'bilayer: the insulator', 'sm');
      for (let x = 384; x <= 576; x += 48) { k.t(x, 66, '−', 'di b'); k.t(x, 128, '+', 'di b'); }
      k.t(360, 50, 'Intracellular fluid: one plate', 'mu sm', 'start'); k.t(360, 150, 'Extracellular fluid: the other', 'mu sm', 'start');
    }],
    'e-rc': [640, 232, 'After a step of current into a resistor and capacitor side by side, the voltage rises to I times R. The capacitor takes most of the current at first and the resistor all of it at the end; the two always add up to the current sent.', k => {
      const A = {x: 76, y: 16, w: 420, h: 84}, B = {x: 76, y: 124, w: 420, h: 84}, xr = [-0.5, 5.5], yr = [-0.06, 1.14];
      const m = k.map(A, xr, yr), n = k.map(B, xr, yr), up = t => t < 0 ? 0 : 1 - Math.exp(-t);
      k.r(A.x, A.y, A.w, A.h, 'plot'); k.r(B.x, B.y, B.w, B.h, 'plot');
      k.p(`M${f1(m.x(0))} ${f1(m.y(1))} H${A.x + A.w} M${f1(n.x(0))} ${f1(n.y(1))} H${B.x + B.w}`, 'm thin dash');
      k.fn(A, xr, yr, up);
      k.fn(B, xr, yr, up, 'tr acc'); k.fn(B, xr, yr, t => t < 0 ? 0 : Math.exp(-t), 'tr dim');
      k.p(`M${f1(m.x(1))} ${A.y + A.h} V${f1(m.y(0.632))}`, 'm thin dash'); k.c(m.x(1), m.y(0.632), 3.5);
      k.t(m.x(1) + 8, m.y(0.632) + 14, '63% of the way at τ', 'sm', 'start');
      k.t(A.x + A.w + 8, m.y(1) + 4, 'V = I R', '', 'start');
      k.t(B.x + B.w + 8, n.y(1) + 4, [['I_R', 'ac'], ' + ', ['I_C', 'di'], ' = I'], '', 'start');
      k.t(n.x(1.7), n.y(0.82) + 17, 'I_R, through the resistor', 'ac sm', 'start');
      k.t(n.x(1.7), n.y(0.18) - 8, 'I_C, onto the capacitor', 'di sm', 'start');
      k.t(A.x - 8, A.y + 14, 'voltage', 'mu sm', 'end'); k.t(B.x - 8, B.y + 14, 'current', 'mu sm', 'end');
      ['0', 'τ', '2τ', '3τ', '4τ', '5τ'].forEach((s, i) => k.t(n.x(i), 224, s, 'mu sm'));
    }],

    /* ---- The Breadboard simulator ---- */
    'b-strips': [640, 270, 'A breadboard. In each column, holes a to e are one strip and f to j another; the rails run along the edges. A resistor and a capacitor each have one leg in the same strip and the other on a minus rail.', k => {
      const X = i => 150 + 21 * (i - 1);
      const ROW = {'t+': 34, 't-': 48, a: 72, b: 86, c: 100, d: 114, e: 128, f: 156, g: 170, h: 184, i: 198, j: 212, 'b+': 236, 'b-': 250};
      k.r(124, 20, 400, 244, 'box', 8);
      for (const r of ['t+', 'b+']) k.r(X(1) - 8, ROW[r] - 5, X(18) - X(1) + 16, 10, 'fb', 5);
      for (const r of ['t-', 'b-']) k.r(X(1) - 8, ROW[r] - 5, X(18) - X(1) + 16, 10, 'fm', 5);
      k.r(X(1) - 8, 139, X(18) - X(1) + 16, 6, 'fm');
      for (const r in ROW) for (let i = 1; i <= 18; i++) k.c(X(i), ROW[r], 2.2, 'fmu');
      for (const r of 'abcdefghij') k.t(135, ROW[r] + 3.5, r, 'mu sm');
      for (const r of ['t+', 'b+']) k.t(135, ROW[r] + 3.5, '+', 'ba sm b');
      for (const r of ['t-', 'b-']) k.t(135, ROW[r] + 3.5, '−', 'sm b');
      for (const i of [1, 4, 15, 18]) k.t(X(i), 63.5, i, 'mu sm');
      k.r(X(1) - 7, 65, 14, 70, 'p', 7); k.r(X(1) - 7, 149, 14, 70, 'q', 7); k.r(X(11) - 7, 65, 14, 70, 'p', 7);
      k.t(116, 37.5, '+ rail: one net', 'sm', 'end'); k.t(116, 51.5, '− rail: ground, 0 V', 'sm', 'end');
      k.t(116, 98, 'a to e:', 'ac', 'end'); k.t(116, 112, 'one strip', 'ac', 'end');
      k.t(116, 145.5, 'the channel', 'mu sm', 'end');
      k.t(116, 182, 'f to j:', 'di', 'end'); k.t(116, 196, 'another', 'di', 'end');
      k.t(116, 239.5, '+ rail: the same net', 'sm', 'end'); k.t(116, 253.5, '− rail: ground, 0 V', 'sm', 'end');
      k.part(X(11), ROW.b, X(9), ROW['t-'], 'R'); k.part(X(11), ROW.c, X(13), ROW['t-'], 'C');
      k.t(X(9) - 5, 63.5, 'R', 'ac b', 'end'); k.t(X(13) + 5, 63.5, 'C', 'di b', 'start');
      [['side by side:', ' b'], ['one leg of each', ''], ['in the same strip,', ''], ['the other leg', ''], ['on a − rail', '']]
        .forEach(([s, c], i) => k.t(532, 84 + i * 15, s, 'sm' + c, 'start'));
    }],

    /* ---- Circuits on the breadboard ---- */
    'c-source': [640, 176, 'An input voltage, its series resistance of 1 megohm, and 10 kilohms of parts in one path: the series resistance is 99% of the path, so it sets the current.', k => {
      k.c(70, 62, 16, 'box'); k.t(70, 66, 'V');
      k.p('M86 62 H120 M440 62 H480 V96 M70 78 V96');
      k.res(120, 62, 280, 62); k.res(280, 62, 440, 62, 'q');
      k.gnd(480, 96); k.gnd(70, 96);
      k.t(200, 42, 'R_s = 1 MΩ', 'ac'); k.t(360, 42, 'your parts: 10 kΩ', 'di');
      k.arrow(96, 50, 114, 50); k.t(105, 43, 'I');
      k.t(565, 58, 'I = V / (R_s + R)'); k.t(565, 78, '≈ V / R_s', 'b');
      k.r(70, 128, 495, 14, 'fac'); k.r(565, 128, 5, 14, 'fdi');
      k.t(70, 160, 'R_s: 99% of the resistance in the path', 'ac sm', 'start'); k.t(570, 160, 'your parts: 1%', 'di sm', 'end');
    }],
    'c-split': [640, 196, 'The same current into a resistor and a capacitor side by side, at three moments: at first the capacitor takes most of it, then less, and once it is full all of it goes through the resistor.', k => {
      [['At first', 'the capacitor takes most of it', 1.2, 4.6], ['As it fills', 'less to C, more through R', 2.9, 2.9],
       ['Once it is full', 'all of it goes through R', 5.8, 0]].forEach(([h, s, wr, wc], i) => {
        const o = 14 + i * 205;
        k.t(o + 95, 20, h, 'b'); k.t(o + 95, 188, s, 'mu sm');
        k.p(`M${o + 95} 32 V58 M${o + 50} 58 H${o + 140} M${o + 50} 142 H${o + 140} M${o + 95} 142 V152`);
        k.res(o + 50, 58, o + 50, 142); k.cap(o + 140, 58, o + 140, 142);
        k.c(o + 95, 58); k.c(o + 95, 142); k.gnd(o + 95, 152);
        k.arrow(o + 30, 80, o + 30, 120, 'p', 6 + wr).style.strokeWidth = wr; k.t(o + 20, 104, 'I_R', 'ac', 'end');
        if (wc) k.arrow(o + 160, 80, o + 160, 120, 'q', 6 + wc).style.strokeWidth = wc;
        k.t(o + 172, 104, wc ? 'I_C' : 'I_C = 0', 'di', 'start');
      });
    }],
    'c-tau': [640, 196, 'The charging curve, marked at each time constant: 63% of the way after one, 86% after two, 95%, 98% and 99% after five.', k => {
      const A = {x: 70, y: 18, w: 470, h: 140}, xr = [-0.4, 5.6], yr = [-0.05, 1.13], m = k.map(A, xr, yr);
      k.r(A.x, A.y, A.w, A.h, 'plot');
      k.p(`M${A.x} ${f1(m.y(1))} H${A.x + A.w}`, 'm thin dash'); k.t(A.x + A.w + 8, m.y(1) + 4, 'V_{max}', '', 'start');
      k.fn(A, xr, yr, t => t < 0 ? 0 : 1 - Math.exp(-t));
      [63, 86, 95, 98, 99].forEach((pc, i) => {
        const t = i + 1, v = 1 - Math.exp(-t);
        k.p(`M${f1(m.x(t))} ${A.y + A.h} V${f1(m.y(v))}`, 'm thin dash'); k.c(m.x(t), m.y(v), 3.5, i ? 'fi' : 'fac');
        k.t(m.x(t) + 6, m.y(v) + 16, pc + '%', i ? 'sm' : 'ac b', 'start'); k.t(m.x(t), 174, (i ? t : '') + 'τ', 'mu sm');
      });
      k.t(m.x(0), 174, '0', 'mu sm'); k.t(A.x + A.w, 190, 'time since the step began', 'mu sm', 'end');
    }],

    /* ---- A-M Systems 1600 and 1700 ---- */
    'a-general': [640, 192, 'The amplifier sits between the electrode and the DAQ: it turns microvolts or millivolts into volts, and Newt divides by the gain again. On the breadboard a plain wire takes its place.', k => {
      const names = [['Preparation', 'Electrode', 'Amplifier', 'ai0', 'Newt'], ['R and C', 'Probe', 'A wire, ×1', 'ai0', 'Newt']];
      const sizes = [['µV to mV', 'still µV to mV', '× gain: volts', 'whole numbers', '÷ gain: µV to mV'],
                     ['0.1 V', '0.1 V', 'still 0.1 V', 'about 330 steps', '0.1 V']];
      ['IN GENERAL', 'ON THE BREADBOARD'].forEach((h, r) => {
        const y = 32 + r * 94;
        k.t(28, y - 9, h, 'hd', 'start');
        names[r].forEach((s, i) => {
          const x = 28 + i * 122;
          k.r(x, y, 100, 38, i === 2 ? 'box on' : 'box', 6); k.t(x + 50, y + 23, s, i === 2 ? 'b' : '');
          k.t(x + 50, y + 54, sizes[r][i], 'mu sm');
          if (i < 4) k.arrow(x + 103, y + 19, x + 119, y + 19, 'm');
        });
      });
    }],
    'a-diff': [640, 196, 'Electrode A carries a spike and mains hum, electrode B the same hum alone. A minus B is the spike without the hum.', k => {
      const g = gauss(rng(7)), nA = Array.from({length: 441}, () => g() * 1.1), nB = Array.from({length: 441}, () => g() * 1.1);
      const hum = x => 12 * Math.sin((x - 160) / 147 * 6.2832 + 0.6);
      const spike = x => -24 * Math.exp(-(((x - 380) / 4) ** 2)) + 9 * Math.exp(-(((x - 390) / 7) ** 2));
      const row = (y, f, c) => k.pts(Array.from({length: 441}, (_, i) => [160 + i, y - f(160 + i, i)]), c);
      row(44, (x, i) => hum(x) + spike(x) + nA[i]); row(104, (x, i) => hum(x) + nB[i]);
      row(164, (x, i) => spike(x) + nA[i] - nB[i], 'tr acc');
      k.p('M40 134 H600', 'm thin');
      k.t(148, 42, 'A, active', '', 'end'); k.t(148, 57, 'spike + hum', 'mu sm', 'end');
      k.t(148, 102, 'B, non-active', '', 'end'); k.t(148, 117, 'the same hum', 'mu sm', 'end');
      k.t(148, 162, 'A − B', 'ac b', 'end'); k.t(148, 177, 'the spike alone', 'mu sm', 'end');
    }],
    'a-divider': [640, 176, 'The electrode and the amplifier input in series share the membrane potential. A 100 gigohm input sees 99.95% of it through a 50 megohm electrode; a 1 megohm input sees 2%.', k => {
      k.c(60, 72, 22, 'box'); k.t(60, 76, 'V_m');
      k.p('M82 72 H96 M60 94 V150 M230 72 H262');
      k.res(96, 72, 230, 72, 'w'); k.res(230, 72, 230, 150);
      k.c(230, 72); k.gnd(60, 150); k.gnd(230, 150);
      k.t(163, 50, 'R_{electrode} = 50 MΩ'); k.t(246, 115, 'R_{in}', 'ac b', 'start');
      k.t(268, 68, 'what the', 'mu sm', 'start'); k.t(268, 81, 'amplifier sees', 'mu sm', 'start');
      k.t(390, 50, 'R_{in} = 10^{11} Ω: the 1600', '', 'start'); k.t(620, 50, '99.95%', 'ac b', 'end');
      k.r(390, 58, 230, 12, 'fac', 2);
      k.t(390, 112, 'R_{in} = 1 MΩ: an ordinary input', '', 'start'); k.t(620, 112, '2%', 'di b', 'end');
      k.r(390, 120, 230, 12, 'box', 2); k.r(390, 120, 5, 12, 'fdi', 2);
      k.t(390, 158, 'the share of V_m that reaches the amplifier', 'mu sm', 'start');
    }],
    'a-bridge': [640, 184, 'A current pulse through the electrode. With the bridge off, the recording jumps by I times the electrode resistance the instant the current starts; balanced, only the membrane\u2019s slow charging is left.', k => {
      [['BRIDGE OFF', 36], ['BRIDGE BALANCED', 0]].forEach(([h, J], i) => {
        const o = 40 + i * 300, X = t => o + t * 260, t0 = 0.3, t1 = 0.72, tau = 0.07, A = 38;
        const v = t => t < t0 ? 0 : t < t1 ? J + A * (1 - Math.exp(-(t - t0) / tau)) : A * (1 - Math.exp(-(t1 - t0) / tau)) * Math.exp(-(t - t1) / tau);
        k.t(o, 20, h, 'hd', 'start');
        k.p(`M${o} 54 H${X(t0)} V40 H${X(t1)} V54 H${o + 260}`, 'tr faint'); k.t(o, 46, 'current', 'mu sm', 'start');
        k.fn({x: o, y: 78, w: 260, h: 90}, [0, 1], [-8, 82], v, i ? 'tr acc' : 'tr', 520);
        if (J) {
          k.p(`M${X(t0) - 7} 160 V${160 - J}`, 'q');
          k.t(X(t0) - 13, 138, 'I × R_{electrode}', 'di sm', 'end'); k.t(X(t0) - 13, 152, '= 50 mV, at once', 'di sm', 'end');
        } else k.t(X(0.51), 110, 'the membrane alone', 'ac sm');
      });
    }],
    'a-humbug': [640, 192, 'What goes into the Humbug is the signal with hum on it. It learns the hum\u2019s own repeating shape and takes it away, leaving the signal.', k => {
      const g = gauss(rng(19)), nz = Array.from({length: 441}, () => g());
      const hum = x => 9 * Math.sin((x - 160) / 110 * 6.2832) + 4 * Math.sin((x - 160) / 110 * 18.85 + 1);
      const sig = x => 16 * Math.exp(-(((x - 330) / 38) ** 2)) + 20 * Math.exp(-(((x - 500) / 4) ** 2));
      const row = (y, f, c) => k.pts(Array.from({length: 441}, (_, i) => [160 + i, y - f(160 + i, i)]), c);
      row(52, (x, i) => hum(x) + sig(x) + nz[i]); row(106, hum, 'tr dim'); row(168, (x, i) => sig(x) + nz[i], 'tr acc');
      k.t(148, 48, 'In', '', 'end'); k.t(148, 63, 'the signal + hum', 'mu sm', 'end');
      k.t(148, 104, 'Learned', 'di b', 'end'); k.t(148, 119, 'the hum\u2019s own shape', 'mu sm', 'end');
      k.t(148, 160, 'Out', 'ac b', 'end'); k.t(148, 175, 'in − learned', 'mu sm', 'end');
    }],

    /* ---- The Humbug ---- */
    'h-chain': [640, 100, 'The Humbug goes after the amplifier\u2019s gain and filters and before the DAQ.', k => {
      const subs = ['µV to mV', 'gain, then filters', 'takes the hum out', 'samples it', '÷ the amplifier\u2019s gain'];
      ['Electrode', 'Amplifier', 'Humbug', 'ai0', 'Newt'].forEach((s, i) => {
        const x = 28 + i * 122;
        k.r(x, 22, 100, 38, i === 2 ? 'box on' : 'box', 6); k.t(x + 50, 45, s, i === 2 ? 'b' : '');
        k.t(x + 50, 78, subs[i], 'mu sm');
        if (i < 4) k.arrow(x + 103, 41, x + 119, 41, 'm');
      });
    }],
    'h-panel': [640, 164, 'The front panel, left to right: the HOLD and BYPASS switches, the indicator light, the CLEAR button, and the INPUT and OUTPUT connectors.', k => {
      k.r(24, 18, 592, 88, 'box', 6);
      [[78, 'HOLD'], [172, 'BYPASS']].forEach(([x, s]) => {
        k.r(x - 15, 34, 30, 36, 'hole', 3); k.r(x - 10, 38, 20, 6, 'fac', 1); k.r(x - 10, 60, 20, 6, 'fm', 1); k.t(x, 92, s, 'hd');
      });
      k.c(266, 52, 6, 'hole'); k.t(266, 92, 'INDICATOR', 'hd');
      k.c(360, 52, 9, 'hole'); k.c(360, 52, 5, 'fi'); k.t(360, 92, 'CLEAR', 'hd');
      [[462, 'INPUT'], [562, 'OUTPUT']].forEach(([x, s]) => { k.c(x, 52, 14, 'hole'); k.c(x, 52, 3, 'fi'); k.t(x, 92, s, 'hd'); });
      [[78, 'keep the replica', 'as it is'], [172, 'hum back in,', 'to compare'], [266, 'flashes while', 'it learns'],
       [360, 'forget, and', 'learn again'], [462, 'from the', 'amplifier'], [562, 'to the DAQ,', 'ai0']].forEach(([x, a, b]) => {
        k.t(x, 126, a, 'mu sm'); k.t(x, 140, b, 'mu sm');
      });
    }],
    'h-hold': [640, 226, 'The hum left in the output when a hand comes near the prep for six seconds. Without HOLD the Humbug learns the hand\u2019s hum, and adds hum for many seconds after the hand has gone. With HOLD the output is clean as soon as the hand has gone.', k => {
      const X = t => 120 + t * 12, t0 = 6, t1 = 12, tau = 7.5, got = 1 - Math.exp(-(t1 - t0) / tau);
      k.r(X(t0), 28, X(t1) - X(t0), 156, 'fm'); k.t(X(9), 20, 'hand near the prep', 'mu sm');
      const row = (y, amp, c) => k.fn({x: 120, y: y - 24, w: 480, h: 48}, [0, 40], [-1, 1],
        t => amp(t) * Math.sin(t * 6.2832 * 1.25), c, 1200);
      row(66, t => t < t0 ? 0 : t < t1 ? Math.exp(-(t - t0) / tau) : -got * Math.exp(-(t - t1) / tau), 'tr dim');
      row(146, t => t >= t0 && t < t1 ? 1 : 0, 'tr acc');
      k.t(108, 63, 'Without HOLD', 'di b', 'end'); k.t(108, 78, 'hum left over', 'mu sm', 'end');
      k.t(108, 143, 'With HOLD', 'ac b', 'end'); k.t(108, 158, 'hum left over', 'mu sm', 'end');
      k.t(X(26), 36, 'the replica is wrong until it relearns', 'di sm'); k.t(X(26), 128, 'clean at once', 'ac sm');
      k.p(`M120 192 H600`, 'm thin');
      [0, 10, 20, 30, 40].forEach(t => { k.p(`M${X(t)} 192 v4`, 'm thin'); k.t(X(t), 208, t + (t === 40 ? ' s' : ''), 'mu sm'); });
      k.t(360, 221, 'the waves are drawn slower than 60 Hz, so they can be seen', 'mu sm');
    }],

    /* ---- The experiment, end to end ---- */
    'x-ground': [640, 150, 'Two ground wires between the bath and the DAQ make a loop that picks up mains hum. Joined at one point, there is no loop.', k => {
      const boxes = o => [['Bath', o, 70], ['Amplifier', o + 85, 80], ['DAQ', o + 180, 70]].map(([s, x, w]) => {
        k.r(x, 40, w, 30, 'box', 5); k.t(x + w / 2, 59, s); return x + w / 2;
      });
      k.t(40, 22, 'TWO PATHS TO GROUND: A LOOP', 'hd', 'start'); k.t(350, 22, 'ONE GROUND, JOINED AT ONE POINT', 'hd', 'start');
      let [a, b, c] = boxes(40);
      k.r(a, 70, c - a, 52, 'fb'); k.p(`M110 55 H125 M205 55 H220 M${a} 70 V122 H${c} V70`); k.gnd(b, 122);
      k.t(b, 101, 'picks up mains hum', 'ba sm');
      [a, b, c] = boxes(350);
      k.p(`M${a} 70 L${b} 122 M${b} 70 V122 M${c} 70 L${b} 122`); k.c(b, 122); k.gnd(b, 122);
    }],

    /* ---- Recording ---- */
    'r-startrecord': [640, 156, 'Start draws the trace the whole time. Only the stretches recorded while Record is on are saved, each as a trial.', k => {
      const g = gauss(rng(3));
      k.t(610, 11, 'running the whole time: drawn, nothing saved', 'mu sm', 'end');
      k.r(90, 16, 520, 8, 'fm', 4); k.t(80, 24, 'Start', '', 'end');
      k.r(200, 44, 100, 60, 'fa'); k.r(420, 44, 120, 60, 'fa');
      k.pts(Array.from({length: 261}, (_, i) => [90 + i * 2, 76 + g() * 3.5 - (i % 37 === 20 ? 22 : 0)]));
      k.t(80, 80, 'the trace', 'mu sm', 'end');
      k.t(250, 40, 'trial 1: saved', 'ac sm b'); k.t(480, 40, 'trial 2: saved', 'ac sm b');
      k.t(80, 126, 'Record', '', 'end');
      k.r(90, 116, 520, 12, 'box', 6); k.r(200, 116, 100, 12, 'fac'); k.r(420, 116, 120, 12, 'fac');
      [[145, 'Off'], [250, 'On'], [360, 'Off'], [480, 'On'], [575, 'Off']].forEach(([x, s]) => k.t(x, 144, s, s === 'On' ? 'ac sm b' : 'mu sm'));
    }],
    'r-wiring': [640, 164, 'RSE measures each input against AI GND, so the ground wire must be connected. DIFF measures ai0 against its partner ai4, so hum on both wires cancels.', k => {
      [['RSE: EACH INPUT AGAINST AI GND', 'AI GND', 'ai0 against AI GND', 'w', 'ground wire'],
       ['DIFF: EACH INPUT AGAINST ITS PARTNER', 'ai4', 'ai0 − ai4: hum on both wires cancels', 'q', '']].forEach(([h, t2, s, c, lab], i) => {
        const o = 40 + i * 310;
        k.t(o, 22, h, 'hd', 'start');
        k.r(o, 52, 76, 64, 'box', 6); k.t(o + 38, 88, 'signal');
        k.r(o + 180, 36, 80, 96, 'box', 6); k.t(o + 252, 52, 'DAQ', 'mu sm', 'end');
        k.p(`M${o + 76} 68 H${o + 180}`, 'p'); k.p(`M${o + 76} 104 H${o + 180}`, c);
        k.t(o + 188, 72, 'ai0', 'mono', 'start'); k.t(o + 188, 108, t2, 'mono', 'start');
        if (lab) k.t(o + 128, 98, lab, 'mu sm');
        k.t(o + 130, 152, s, 'sm');
      });
    }],
    'r-trial': [640, 154, 'Three stimuli. Around each one a stretch is kept as a trial: the time before it, the stimulus, and the same time after. Nothing between them is kept.', k => {
      const g = gauss(rng(11)), S = [170, 330, 490];
      k.t(80, 38, 'stimulus', 'mu sm', 'end'); k.t(80, 96, 'recording', 'mu sm', 'end');
      S.forEach((s, i) => { k.r(s - 50, 54, 116, 72, 'fa'); k.t(s + 8, 144, 'trial ' + (i + 1), 'ac sm b'); });
      k.t(258, 144, 'not kept', 'mu sm'); k.t(418, 144, 'not kept', 'mu sm');
      k.p('M90 40 ' + S.map(s => `H${s} V26 H${s + 16} V40`).join(' ') + ' H610', 'tr');
      k.pts(Array.from({length: 261}, (_, i) => {
        const x = 90 + i * 2;
        let v = g() * 2.2;
        for (const s of S) { const u = x - s - 20; if (u > 0) v += 24 * (u / 14) * Math.exp(1 - u / 14); }
        return [x, 92 - v];
      }));
      k.t(S[0] - 25, 120, 'before', 'mu sm'); k.t(S[0] + 41, 120, 'after', 'mu sm');
    }],
    'r-complex': [640, 166, 'A stimulus of three segments, A, B and C. A plus 0.5 in the dashed box of B raises its level each trial: 0, 0.5, 1, 1.5.', k => {
      k.r(300, 14, 50, 18, 'm dash'); k.t(325, 27, '+0.5', 'mono'); k.p('M325 32 V54', 'm thin');
      for (let i = 0; i < 4; i++) {
        const y = 122 - i * 22;
        k.p(`M90 122 H230 V${y} H420 V122 H560`, i === 3 ? 'tr acc' : 'tr faint');
        k.t(428, i ? y + 4 : 116, `trial ${i + 1}: ${i * 0.5}`, i === 3 ? 'ac sm' : 'mu sm', 'start');
      }
      [['A', 90, 140], ['B', 230, 190], ['C', 420, 140]].forEach(([s, x, w]) => { k.r(x, 136, w, 18, 'box'); k.t(x + w / 2, 149, s, 'b'); });
      k.t(80, 126, 'stimulus', 'mu sm', 'end'); k.t(80, 149, 'segments', 'mu sm', 'end');
    }],

    /* ---- Choosing a sampling rate ---- */
    's-share': [640, 140, 'One converter shared between the channels: 100,000 samples a second for one channel, 50,000 each for two, 20,000 each for five, 12,500 each for eight.', k => {
      [[1, 100000], [2, 50000], [5, 20000], [8, 12500]].forEach(([n, r], i) => {
        const y = 22 + i * 30, w = r / 100000 * 300;
        k.t(140, y + 11, n + (n > 1 ? ' channels' : ' channel'), '', 'end'); k.r(150, y, w, 14, 'fac', 2);
        k.t(150 + w + 8, y + 11, r.toLocaleString('en-US') + ' per second' + (n > 1 ? ' each' : ''), 'mono', 'start');
      });
    }],

    /* ---- Signal size and the USB-6003 ---- */
    'g-aim': [640, 108, 'The DAQ range from minus 10 to plus 10 volts. Aim for the biggest signal to reach 3 to 5 volts either way: near zero it is only a few steps tall, and past 10 volts it is clipped.', k => {
      const X = v => 320 + v * 25;
      k.r(X(-10), 40, 500, 22, 'box'); k.r(X(-5), 40, 50, 22, 'fa'); k.r(X(3), 40, 50, 22, 'fa');
      k.r(X(-10) - 30, 40, 30, 22, 'fb'); k.r(X(10), 40, 30, 22, 'fb');
      k.t(X(-4), 32, 'aim here', 'ac sm b'); k.t(X(4), 32, 'aim here', 'ac sm b'); k.t(320, 32, 'a few steps tall', 'mu sm');
      k.t(X(-10) - 15, 32, 'clipped', 'ba sm'); k.t(X(10) + 15, 32, 'clipped', 'ba sm');
      for (const v of [-10, -5, 0, 5, 10]) { k.p(`M${X(v)} 62 v5`, 'm'); k.t(X(v), 80, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V', 'mu sm'); }
      k.t(320, 99, 'the biggest signal you expect, at the amplifier\u2019s output', 'mu sm');
    }],

    /* ---- Low-pass and high-pass filters ---- */
    'f-bands': [640, 174, 'Where each part of a recording sits in frequency: drift below 1 hertz, mains hum at 60 hertz and its multiples, spikes from 300 hertz to 5 kilohertz, hiss everywhere. A low cut-off and a high cut-off keep the band between them.', k => {
      const X = f => 60 + (Math.log10(f) + 1) / 5.3 * 540;
      k.r(X(0.1), 38, X(1) - X(0.1), 26, 'fm', 3); k.t((X(0.1) + X(1)) / 2, 55, 'drift', 'sm');
      k.r(X(300), 38, X(5000) - X(300), 26, 'fa', 3); k.t((X(300) + X(5000)) / 2, 55, 'spikes', 'ac sm b');
      for (const f of [60, 120, 180]) k.p(`M${f1(X(f))} 34 V68`, 'bd');
      k.t(X(60) - 4, 28, 'mains hum: 60, 120, 180 Hz', 'ba sm', 'start');
      k.p(`M${X(0.1)} 98 L${f1(X(20000))} 98 L${f1(X(20000))} 82 Z`, 'fq'); k.t(X(0.1) + 2, 84, 'hiss: at every frequency, most at the top', 'di sm', 'start');
      k.p(`M${X(0.1)} 110 H${f1(X(20000))}`, 'm');
      [[0.1, '0.1 Hz'], [1, '1'], [10, '10'], [100, '100'], [1000, '1 kHz'], [10000, '10 kHz']].forEach(([f, s]) => {
        k.p(`M${f1(X(f))} 110 v5`, 'm'); k.t(X(f), 127, s, 'mu sm');
      });
      const a = X(10), b = X(10000);
      k.p(`M${f1(a)} 142 V154 M${f1(b)} 142 V154 M${f1(a)} 148 H${f1(b)}`, 'p');
      k.t((a + b) / 2, 142, 'kept: the band between', 'ac sm b');
      k.t(a, 168, 'low cut-off, 10 Hz', 'sm'); k.t(600, 168, 'high cut-off, 10 kHz', 'sm', 'end');
    }],
    'f-sag': [640, 146, 'A square step through a high-pass filter set too high: it sags back toward zero, and overshoots the other way when the step ends.', k => {
      const X = t => 70 + t * 500, t0 = 0.22, t1 = 0.62, tau = 0.13, A = 46, y0 = 84;
      k.p(`M${X(0)} ${y0} H${X(t0)} V${y0 - A} H${X(t1)} V${y0} H${X(1)}`, 'tr faint dash');
      k.fn({x: 70, y: y0 - 60, w: 500, h: 120}, [0, 1], [-60, 60],
        t => t < t0 ? 0 : t < t1 ? A * Math.exp(-(t - t0) / tau) : A * (Math.exp(-(t1 - t0) / tau) - 1) * Math.exp(-(t - t1) / tau), 'tr acc', 600);
      k.t(X(0.3), y0 - A - 7, 'what went in: a square step', 'mu sm', 'start');
      k.t(X(0.34), y0 - 22, 'it sags back toward zero', 'ac sm', 'start');
      k.t(X(t1) + 40, y0 + 42, 'and overshoots when the step ends', 'ac sm', 'start');
    }],

    /* ---- Finding and sorting spikes ---- */
    'k-idea': [640, 180, 'Finding: a dot at every place the trace crosses the threshold. Sorting: the cut-out shapes fall into two units, one big and one small.', k => {
      const g = gauss(rng(5)), wave = (u, A) => -A * Math.exp(-((u / 3) ** 2)) + 0.4 * A * Math.exp(-(((u - 7) / 5) ** 2));
      const big = [70, 150, 228], small = [110, 190, 262];
      k.t(30, 22, 'FINDING: CROSS THE THRESHOLD', 'hd', 'start'); k.t(400, 22, 'SORTING: BY SHAPE', 'hd', 'start');
      k.r(30, 34, 300, 130, 'plot');
      k.p('M30 106 H330', 'bd thin dash'); k.t(326, 118, 'threshold', 'ba sm', 'end');
      k.pts(Array.from({length: 301}, (_, i) => {
        const x = 30 + i;
        let v = g() * 2;
        for (const s of big) v += wave(x - s, 44);
        for (const s of small) v += wave(x - s, 24);
        return [x, 92 - v];
      }));
      for (const s of big) k.c(s, 143, 3, 'fac');
      for (const s of small) k.c(s, 123, 3, 'fdi');
      k.arrow(342, 99, 388, 99, 'm');
      [[35, 'unit 1', 'tr acc', 'ac'], [19, 'unit 2', 'tr dim', 'di']].forEach(([A, s, c, tc], j) => {
        const y = 34 + j * 70, y0 = y + (j ? 22 : 16);
        k.r(400, y, 200, 60, 'plot');
        for (let n = 0; n < 3; n++) k.pts(Array.from({length: 61}, (_, i) => [440 + i * 2, y0 - wave((i - 20) / 1.6, A) - g() * 1.5]), c);
        k.t(592, y + 16, s, tc + ' sm b', 'end');
      });
    }],
    'k-cleanup': [640, 186, 'A spike goes down and then swings back up; the waveform kept runs from 1 millisecond before its peak to 2 after, and no other event can start in the dead time. An artifact goes one way only.', k => {
      const X = t => 150 + t * 75, wave = t => -50 * Math.exp(-((t / 0.18) ** 2)) + 21 * Math.exp(-(((t - 0.5) / 0.3) ** 2));
      k.t(40, 20, 'A SPIKE: DOWN, THEN UP', 'hd', 'start'); k.t(430, 20, 'AN ARTIFACT: ONE WAY ONLY', 'hd', 'start');
      k.r(X(-1), 34, 225, 110, 'fa');
      k.p('M40 94 H380 M430 94 H600', 'bd thin dash'); k.t(44, 106, 'threshold', 'ba sm', 'start');
      k.fn({x: 40, y: 40, w: 340, h: 100}, [(40 - 150) / 75, (380 - 150) / 75], [-62, 38], wave);
      k.t(252, 54, 'the swing back', 'sm', 'start');
      k.r(X(0), 149, 75, 6, 'fdi'); k.t(X(1) + 7, 156, 'dead time, 1 ms', 'di sm', 'start');
      k.t(X(0.5), 176, 'the waveform kept: 1 ms before the peak, 2 ms after', 'ac sm');
      k.fn({x: 430, y: 40, w: 170, h: 100}, [-1.1, 1.17], [-62, 38], t => -50 * Math.exp(-((t / 0.22) ** 2)));
      k.t(515, 176, 'no swing back: Biphasic leaves it out', 'mu sm');
    }],

    /* ---- Responses to a stimulus ---- */
    'p-phase': [640, 184, 'Two cycles of a sine-wave stimulus marked in degrees: 0 where it rises through its middle, 90 at its peak, 180, 270, and 360 which is 0 of the next cycle. The spikes land near 90 degrees in both cycles.', k => {
      k.t(52, 74, 'stimulus', 'mu sm', 'end'); k.t(52, 158, 'spikes', 'mu sm', 'end');
      [0, 90, 180, 270, 360, 450, 540, 630, 720].forEach(d => {
        const x = 80 + d / 360 * 250;
        k.p(`M${x} 26 V164`, 'm thin dash');
        k.t(x, 18, d === 360 ? '360° = 0°' : (d > 360 ? d - 360 : d) + '°', d > 360 ? 'mu sm' : 'sm');
      });
      k.p('M80 70 H580', 'm thin');
      k.fn({x: 80, y: 34, w: 500, h: 72}, [0, 4 * Math.PI], [-1.1, 1.1], Math.sin);
      k.p('M136 146 V162 M144 146 V162 M149 146 V162 M387 146 V162 M393 146 V162 M400 146 V162', 'p');
      k.t(330, 180, 'the spikes land near 90° in every cycle', 'ac sm');
    }],

    /* ---- DataPad recipes ---- */
    'd-table': [640, 204, 'Three trials on the left, each with the last 50 milliseconds of segment B shaded. Each becomes one row of the table, and the shaded stretch gives its Vss column.', k => {
      const rows = [[1, '−68.2', '−79.9', '−11.7', 28], [2, '−68.0', '−74.1', '−6.1', 14], [3, '−68.3', '−68.4', '−0.1', 0]], g = gauss(rng(9));
      const cx = [355, 425, 500, 575];
      k.t(40, 22, 'EACH TRIAL', 'hd', 'start');
      k.r(465, 12, 70, 168, 'fa', 4);
      ['Trial', 'V_{base}', 'V_{ss}', 'ΔV'].forEach((s, i) => k.t(cx[i], 30, s, i === 2 ? 'ac b' : 'b'));
      k.p('M330 40 H610', 'm');
      rows.forEach(([n, a, b, d, dv], r) => {
        const y = 66 + r * 50;
        k.r(180, y - 24, 34, 48, 'fa');
        k.pts(Array.from({length: 111}, (_, i) => {
          const x = 40 + i * 2, u = x - 110;
          return [x, y - 10 + g() * 1.2 + (u > 0 && x < 214 ? dv * (1 - Math.exp(-u / 14)) : x >= 214 ? dv * Math.exp(-(x - 214) / 14) : 0)];
        }));
        k.arrow(268, y, 322, y, 'm');
        [n, a, b, d].forEach((s, i) => k.t(cx[i], y + 4, s, i ? 'mono' : ''));
        if (r) k.p(`M330 ${y - 25} H610`, 'm thin');
      });
      [['A', 75], ['B', 162], ['C', 237]].forEach(([s, x]) => k.t(x, 196, s, 'mu sm b'));
      k.t(500, 196, 'mean(Vm, B, last 50 ms)', 'mono ac');
    }],
    'd-area': [640, 150, 'The area under a curve cut into thin strips, one per sample; the Sum adds them all up.', k => {
      const f = x => 62 * ((x - 100) / 60) * Math.exp(1 - (x - 100) / 60);
      for (let x = 100; x < 400; x += 12) { const h = Math.max(0, f(x + 6)); k.r(x, 122 - h, 12, h, 'strip'); }
      k.p('M60 122 H440', 'm');
      k.pts(Array.from({length: 191}, (_, i) => { const x = 60 + i * 2; return [x, 122 - (x > 100 ? f(x) : 0)]; }));
      k.t(456, 58, 'one strip for each sample:', '', 'start'); k.t(456, 76, 'as tall as the trace,', '', 'start'); k.t(456, 94, 'one sample wide', '', 'start');
      k.t(456, 124, 'Sum: every strip added up', 'ac b', 'start');
    }],
    'd-rows': [640, 196, 'Six trials, two at each of three step sizes, on the left. Set to each group, the table shows three rows: each group\u2019s mean and its standard error.', k => {
      const T = [['Step −0.2 nA', '−11.7', '−11.3', '−11.5 ± 0.2'], ['Step −0.1 nA', '−6.1', '−5.9', '−6.0 ± 0.1'], ['Step 0 nA', '−0.1', '0.1', '0.0 ± 0.1']];
      k.t(40, 20, 'Rows: each trial', 'b', 'start'); k.t(390, 20, 'Rows: each group', 'b', 'start');
      ['Trial', 'Stimulus', 'ΔV (mV)'].forEach((s, i) => k.t([60, 150, 245][i], 42, s, 'mu sm'));
      ['Stimulus', 'n', 'ΔV, mean ± SEM'].forEach((s, i) => k.t([440, 505, 570][i], 42, s, 'mu sm'));
      T.forEach(([st, a, b, mean], gi) => {
        const y = 52 + gi * 46, ym = y + 22, F = ['fa', 'fq', 'fm'][gi];
        k.r(36, y, 250, 44, F, 4); k.r(390, ym - 13, 230, 26, F, 4);
        [a, b].forEach((v, j) => { const yy = y + 16 + j * 22; k.t(60, yy, gi * 2 + j + 1); k.t(150, yy, st, 'sm'); k.t(245, yy, v, 'mono'); });
        k.p(`M292 ${y + 11} H318 V${y + 33} H292`, 'm'); k.arrow(318, ym, 384, ym, 'm');
        k.t(440, ym + 4, st, 'sm'); k.t(505, ym + 4, '2', 'mono'); k.t(570, ym + 4, mean, 'mono');
      });
    }],

    /* ---- Where to measure ---- */
    'w-hum': [640, 166, 'Mains hum under two baseline windows. Over 50 milliseconds, three whole cycles, its ups and downs cancel. Over 20 milliseconds, 1.2 cycles, the extra fifth of a cycle is left in the mean.', k => {
      [[180, '50 ms: three whole cycles', 'the ups and downs cancel'], [72, '20 ms: 1.2 cycles', 'the extra fifth stays in the mean']].forEach(([w, s1, s2], i) => {
        const o = 40 + i * 310, a = o + 40, yc = 74, sy = x => yc - 24 * Math.sin((x - a) / 60 * 2 * Math.PI), whole = Math.floor(w / 60) * 60;
        const lobe = (x0, x1, c) => k.p(`M${x0} ${yc} ` + Array.from({length: x1 - x0 + 1}, (_, j) => `L${x0 + j} ${f1(sy(x0 + j))}`).join(' ') + ` L${x1} ${yc} Z`, c);
        lobe(a, a + whole, 'fa'); if (w > whole) lobe(a + whole, a + w, 'fb');
        k.p(`M${o} ${yc} H${o + 260}`, 'm thin'); k.pts(Array.from({length: 261}, (_, j) => [o + j, sy(o + j)]));
        k.p(`M${a} 36 V112 M${a + w} 36 V112`, 'p thin');
        k.t(o + 130, 138, s1, 'b'); k.t(o + 130, 154, s2, i ? 'ba sm' : 'ac sm');
      });
    }],
    'w-max': [640, 166, 'A noisy flat stretch of a trace. The mean sits at the level; the Max is the single noisiest sample, well above it.', k => {
      const g = gauss(rng(21)), ys = Array.from({length: 221}, () => g() * 9), mx = ys.indexOf(Math.max(...ys)), yM = 92 - ys[mx];
      k.r(60, 30, 440, 124, 'fa');
      k.pts(ys.map((v, i) => [60 + i * 2, 92 - v]));
      k.p('M60 92 H500', 'p'); k.p(`M60 ${f1(yM)} H500`, 'q thin dash'); k.c(60 + mx * 2, yM, 5, 'q');
      k.t(508, 96, 'Mean: the level', 'ac b', 'start');
      k.t(508, yM - 11, 'Max: the one', 'di b', 'start'); k.t(508, yM + 4, 'noisiest sample', 'di b', 'start');
    }],

    /* ---- Plots and figures ---- */
    'pl-spread': [640, 202, 'The same 36 values drawn five ways: a bar that shows only their mean, every value as a dot, a box, a violin and a histogram.', k => {
      const g = gauss(rng(4)), v = Array.from({length: 36}, () => Math.exp(g() * 0.45)).sort((a, b) => a - b);
      const hi = v[35] * 1.05, Y = x => 160 - x / hi * 130, q = p => v[Math.round(p * 35)], cx = i => 70 + i * 105;
      const mean = v.reduce((a, b) => a + b) / 36;
      k.t(30, 18, 'THE SAME 36 VALUES, FIVE WAYS', 'hd', 'start');
      k.p('M30 160 H450 M480 160 H620', 'm');
      k.r(cx(0) - 18, Y(mean), 36, 160 - Y(mean), 'fm'); k.p(`M${cx(0) - 18} 160 V${f1(Y(mean))} h36 V160`, 'm');
      v.forEach((x, i) => k.c(cx(1) + ((i * 7) % 11 - 5) * 3, Y(x), 2.3, 'fac'));
      const q1 = q(0.25), q2 = q(0.5), q3 = q(0.75), iqr = q3 - q1, wl = v.find(x => x >= q1 - 1.5 * iqr), wh = [...v].reverse().find(x => x <= q3 + 1.5 * iqr);
      k.r(cx(2) - 16, Y(q3), 32, Y(q1) - Y(q3), 'box');
      k.p(`M${cx(2) - 16} ${f1(Y(q2))} h32 M${cx(2)} ${f1(Y(q3))} V${f1(Y(wh))} M${cx(2)} ${f1(Y(q1))} V${f1(Y(wl))} M${cx(2) - 8} ${f1(Y(wh))} h16 M${cx(2) - 8} ${f1(Y(wl))} h16`);
      v.filter(x => x > wh || x < wl).forEach(x => k.c(cx(2), Y(x), 3, 'w'));
      const dens = x => v.reduce((s, u) => s + Math.exp(-(((x - u) / 0.22) ** 2) / 2), 0), lo = Math.max(0, v[0] - 0.3);
      const grid = Array.from({length: 60}, (_, i) => lo + (hi - lo) * i / 59), top = Math.max(...grid.map(dens));
      const side = s => grid.map(x => [cx(3) + s * dens(x) / top * 26, Y(x)]);
      k.pts([...side(-1), ...side(1).reverse()], 'strip');
      const counts = Array(8).fill(0);
      v.forEach(x => counts[Math.min(7, Math.floor(x / hi * 8))]++);
      const cm = Math.max(...counts);
      counts.forEach((c, i) => k.r(486 + i * 16, 160 - c / cm * 110, 15, c / cm * 110, 'strip'));
      [['Bar', 'the mean alone'], ['Dots', 'every value'], ['Box', 'median, middle half'], ['Violin', 'where they pile up']]
        .forEach(([s, u], i) => { k.t(cx(i), 178, s, 'b'); k.t(cx(i), 194, u, 'mu sm'); });
      k.t(550, 178, 'Histogram', 'b'); k.t(550, 194, 'how many in each bin', 'mu sm');
    }],
    'pl-bars': [640, 150, 'The same 12 values with three error bars round their mean: plus or minus the SD is widest, the SEM narrowest, and the 95% confidence interval about twice the SEM.', k => {
      const g = gauss(rng(8)), v = Array.from({length: 12}, () => 60 + g() * 14), n = v.length, mean = v.reduce((a, b) => a + b) / n;
      const sd = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)), sem = sd / Math.sqrt(n), Y = x => 140 - (x - 20) * 1.5;
      k.t(30, 18, 'THE SAME 12 VALUES, THREE ERROR BARS', 'hd', 'start');
      [['± SD', sd, 'how spread out', 'the values are'], ['± SEM', sem, 'how well the mean', 'is known'], ['± 95% CI', 2.2 * sem, 'about 2 SEM', 'each side']].forEach(([s, e, l1, l2], i) => {
        const cx = 110 + i * 200;
        v.forEach((x, j) => k.c(cx - 30 + ((j * 5) % 7 - 3) * 4, Y(x), 2.6, 'fmu'));
        k.p(`M${cx + 14} ${f1(Y(mean + e))} V${f1(Y(mean - e))} M${cx + 8} ${f1(Y(mean + e))} h12 M${cx + 8} ${f1(Y(mean - e))} h12`, 'p');
        k.c(cx + 14, Y(mean), 4, 'fac');
        k.t(cx + 30, Y(mean) - 2, s, 'ac b', 'start'); k.t(cx + 30, Y(mean) + 13, l1, 'mu sm', 'start'); k.t(cx + 30, Y(mean) + 26, l2, 'mu sm', 'start');
      });
    }],
    'pl-fits': [640, 132, 'The shape of each curve Newt can fit: a straight line, a polynomial that bends, an exponential that levels off, a Boltzmann S, a power law that steepens, a logarithm that flattens.', k => {
      [['Linear', u => 0.15 + 0.7 * u], ['Polynomial', u => 0.15 + 2.6 * (u - 0.55) ** 2], ['Exponential', u => 0.1 + 0.85 * Math.exp(-4 * u)],
       ['Boltzmann', u => 0.08 + 0.84 / (1 + Math.exp((0.5 - u) / 0.08))], ['Power law', u => 0.05 + 0.9 * u ** 2.4],
       ['Logarithmic', u => 0.12 + 0.2 * Math.log(1 + 60 * u)]].forEach(([s, f], i) => {
        const x = 24 + i * 101;
        k.p(`M${x} 24 V100 H${x + 86}`, 'm'); k.fn({x: x + 4, y: 28, w: 78, h: 68}, [0, 1], [0, 1], f, 'tr acc', 60); k.t(x + 43, 120, s, 'sm');
      });
    }],

    /* ---- Comparing groups ---- */
    'sg-many': [640, 150, 'The chance that at least one test comes out significant by luck: 5% for one test, 14% for three, 26% for six, 40% for ten.', k => {
      k.t(40, 18, 'THE CHANCE THAT AT LEAST ONE TEST IS \u201cSIGNIFICANT\u201d BY LUCK', 'hd', 'start');
      [[2, 1, 5], [3, 3, 14], [4, 6, 26], [5, 10, 40]].forEach(([gr, t, pc], i) => {
        const y = 34 + i * 28;
        k.t(210, y + 11, `${gr} groups: ${t} ${t > 1 ? 'tests' : 'test'}`, '', 'end');
        k.r(220, y, pc * 7, 14, i ? 'fba' : 'fmu', 2); k.t(220 + pc * 7 + 8, y + 11, pc + '%', 'mono', 'start');
      });
    }],
    'sg-n': [640, 176, 'Four hundred spikes from two cells are one cell against one other cell. One number from each of six cells is three cells against three.', k => {
      const g = gauss(rng(13));
      k.t(40, 20, '400 SPIKES FROM 2 CELLS', 'hd', 'start'); k.t(360, 20, 'ONE NUMBER FROM EACH CELL', 'hd', 'start');
      k.p('M330 34 V150', 'm thin');
      [[110, 96, 'fmu'], [220, 70, 'fdi']].forEach(([cx, cy, c]) => { for (let i = 0; i < 90; i++) k.c(cx + g() * 16, cy + g() * 7, 1.5, c); });
      k.t(110, 142, 'control cell', 'sm'); k.t(220, 142, 'drug cell', 'sm'); k.t(165, 164, 'n = 1 per group: any two cells differ', 'ba sm b');
      [[420, [100, 88, 108], 'fmu'], [530, [74, 94, 82], 'fdi']].forEach(([cx, ys, c]) => ys.forEach((y, i) => k.c(cx + (i - 1) * 14, y, 5, c)));
      k.t(420, 142, 'control cells', 'sm'); k.t(530, 142, 'drug cells', 'sm'); k.t(475, 164, 'n = 3 per group: the number of cells', 'ac sm b');
    }],

    /* ---- Trends and relationships ---- */
    'sr-resid': [640, 200, 'Points round a fitted line, each joined to the line by its vertical miss, the residual.', k => {
      const g = gauss(rng(17)), P = Array.from({length: 9}, (_, i) => { const x = 0.08 + i * 0.105; return [x, 0.15 + 0.7 * x + g() * 0.1]; });
      const [a, b] = lsq(P), X = x => 70 + x * 160, Y = y => 180 - y * 160;
      k.r(70, 20, 160, 160, 'plot');
      k.p(`M${X(0)} ${f1(Y(a))} L${X(1)} ${f1(Y(a + b))}`, 'tr');
      P.forEach(([x, y]) => { k.p(`M${f1(X(x))} ${f1(Y(y))} V${f1(Y(a + b * x))}`, 'q'); k.c(X(x), Y(y), 3.5, 'fac'); });
      k.t(260, 70, 'Each point misses the line', '', 'start'); k.t(260, 88, 'by its residual', 'di b', 'start');
      k.t(260, 124, 'The line of best fit makes the sum', '', 'start'); k.t(260, 142, 'of the squared residuals as small as it can', '', 'start');
    }],
    'sr-fooled': [640, 182, 'Four scatter plots that fool a straight line: a curve, one far point, too narrow a range of x, and two clumps.', k => {
      const g = gauss(rng(23));
      [['A curve fitted with a line', Array.from({length: 12}, (_, i) => { const x = 0.06 + i * 0.08; return [x, 0.12 + 0.75 * (1 - Math.exp(-4.5 * x)) + g() * 0.02]; })],
       ['One far point', [...Array.from({length: 10}, () => [0.2 + g() * 0.07, 0.25 + g() * 0.07]), [0.88, 0.86]]],
       ['Too narrow a range of x', Array.from({length: 10}, (_, i) => { const x = 0.44 + i * 0.013; return [x, 0.1 + 0.8 * x + g() * 0.1]; })],
       ['Two clumps', [...Array.from({length: 7}, () => [0.25 + g() * 0.06, 0.28 + g() * 0.06]), ...Array.from({length: 7}, () => [0.72 + g() * 0.06, 0.72 + g() * 0.06])]],
      ].forEach(([s, P], i) => {
        const o = 28 + i * 152, X = x => o + x * 128, Y = y => 150 - Math.min(0.97, Math.max(0.03, y)) * 128, [a, b] = lsq(P);
        k.r(o, 22, 128, 128, 'plot');
        if (i === 2) k.p(`M${X(0.04)} ${f1(Y(0.132))} L${X(0.96)} ${f1(Y(0.868))}`, 'm thin dash');
        else k.p(`M${f1(X(0.04))} ${f1(Y(a + b * 0.04))} L${f1(X(0.96))} ${f1(Y(a + b * 0.96))}`, 'tr');
        P.forEach(([x, y], j) => k.c(X(x), Y(y), 3, i === 1 && j === P.length - 1 ? 'ring' : i === 3 && j > 6 ? 'fdi' : 'fac'));
        k.t(o + 64, 170, s, 'sm');
      });
    }],

    /* ---- Parametric or non-parametric? ---- */
    'st-logs': [640, 170, 'A histogram of latencies with a long tail to the right; the logarithms of the same values make a bell.', k => {
      const g = gauss(rng(31)), v = Array.from({length: 300}, () => Math.exp(2.7 + g() * 0.55));
      const hist = (o, vals, lo, hi) => {
        const c = Array(20).fill(0);
        vals.forEach(x => { const i = Math.floor((x - lo) / (hi - lo) * 20); if (i >= 0 && i < 20) c[i]++; });
        const m = Math.max(...c);
        c.forEach((n, i) => k.r(o + i * 11, 140 - n / m * 104, 10, n / m * 104, 'strip'));
        k.p(`M${o} 140 h220`, 'm');
      };
      hist(40, v, 0, 60); hist(380, v.map(Math.log10), 0.5, 1.9);
      k.arrow(282, 92, 358, 92, 'm'); k.t(320, 84, 'take logs', 'sm');
      k.t(150, 160, 'latency (ms): a long tail to the right', 'sm'); k.t(490, 160, 'log_{10} of the same values: a bell', 'sm');
    }],
    'st-floor': [640, 166, 'The 20 ways to pick which three of six cells are labeled drug. Only one puts the drug on the three largest values and one on the three smallest: 2 in 20, so the smallest p is 0.10.', k => {
      const combos = [];
      for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) combos.push([a, b, c]);
      k.t(34, 22, 'SIX CELLS, THREE LABELED \u201cDRUG\u201d: THE 20 WAYS', 'hd', 'start');
      combos.forEach((cmb, n) => {
        const x = 34 + (n % 10) * 58, y = 52 + Math.floor(n / 10) * 34, ext = n === 0 || n === 19;
        if (ext) k.r(x - 7, y - 9, 54, 18, n ? 'fa' : 'fq', 5);
        for (let r = 0; r < 6; r++) k.c(x + r * 8, y, 3, cmb.includes(r) ? (ext ? (n ? 'fac' : 'fdi') : 'fi') : 'hole');
      });
      k.t(34, 122, 'every drug value on top: 1 of the 20', 'ac sm b', 'start'); k.t(34, 138, 'every drug value at the bottom: 1 of the 20', 'di sm b', 'start');
      k.t(606, 132, 'p = 2 ÷ 20 = 0.10', 'lg b', 'end');
      k.t(34, 158, 'filled: a drug cell; each six runs from the smallest value to the largest', 'mu sm', 'start');
    }],
  };

  for (const svg of document.querySelectorAll('svg[data-pic]')) {
    const pic = PICS[svg.dataset.pic];
    if (!pic) continue;
    svg.setAttribute('viewBox', `0 0 ${pic[0]} ${pic[1]}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', pic[2]);
    pic[3](kit(svg));
  }
})();
