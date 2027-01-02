// Self-check for wisp_runner_2.html. No dependencies:  node selfcheck.js
// Runs the real game loop with a fake DOM and real key events, with localStorage blocked:
// a bot starts a new game from the menu and plays all 30 levels.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, 'wisp_runner_2.html'), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
assert(!/https?:\/\//.test(html), 'the game must not load anything from the network');

function boot({ save, blocked, system = false, seed = 1, width = 960, height = 640, dpr = 1, search = '' } = {}) {
  const on = {}, store = { wisprunner_save: save };
  const grad = { addColorStop() {} };
  const ctx2d = new Proxy({}, {
    get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 50 }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /Gradient$/.test(k) ? () => grad : () => {},
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const els = {};
  const g = {
    console, URLSearchParams, location: { search }, setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, innerWidth: width, innerHeight: height, devicePixelRatio: dpr,
    performance: { now: () => g.now }, now: 0, matchMedia: () => ({ matches: system }),
    requestAnimationFrame: f => { g.raf = f; },
    addEventListener: (e, f) => { on[e] = f; },
    document: { documentElement: {}, addEventListener: (e, f) => { on[e] = f; }, getElementById: id => els[id] ??= { style: {}, getContext: () => ctx2d }, createElement: () => ({ style: {}, getContext: () => ctx2d }) },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
  };
  g.window = g;
  if (blocked) Object.defineProperty(g, 'localStorage', { get() { throw new Error('SecurityError'); } });
  vm.createContext(g);
  vm.runInContext(`{ let s = ${seed}; Math.random = () => (s = s * 48271 % 2147483647) / 2147483647; }`, g);
  vm.runInContext(code + '\n;globalThis.x = { G, STATES, tech, align, climb, negotiate, isoToScreen, FX, STRINGS, CITY_DATA, GLYPHS, MARKS, textWidth, MISS_PAUSE };', g);
  g.initAudio = () => {}; // no sound here
  const held = new Set();
  const game = {
    ...g.x, on, store, g, els,
    get state() { return Object.keys(g.x.STATES)[g.x.G.state]; },
    frame(hz = 60) { g.now += 1000 / hz; g.raf(g.now); },
    down(code) { held.add(code); on.keydown({ code, key: code, preventDefault() {} }); },
    up(code) { held.delete(code); on.keyup({ code }); },
    hold(codes) { for (const c of [...held]) if (!codes.includes(c)) game.up(c); for (const c of codes) if (!held.has(c)) game.down(c); },
    press(code, hz = 60) { game.down(code); for (let i = 0; i < hz / 30; i++) game.frame(hz); game.up(code); },
  };
  return game;
}

// Drives the current level with the keyboard until it ends. Returns the final state.
function play(b, hz = 60) {
  const { G, tech, align, climb, negotiate } = b;
  const level = G.level;
  for (let i = 0; i < hz * 900; i++) {
    let keys = [], space = false;
    if (b.state === 'PLAYING') {
      const d = p => Math.hypot(p.x - tech.x, p.y - tech.y);
      const q = G.installPoints.filter(p => !p.done).sort((p, r) => d(p) - d(r))[0];
      if (d(q) < 1) space = true;
      else {
        // steer on screen: hold the arrow that gets closest to the target from this camera
        const from = b.isoToScreen(tech.x, tech.y), to = b.isoToScreen(q.x, q.y);
        const u = (to.sx - from.sx) / 32, v = (to.sy - from.sy) / 16, right = u + v, down = v - u;
        keys = [Math.abs(right) > 0.3 ? (right > 0 ? 'ArrowRight' : 'ArrowLeft') : (down > 0 ? 'ArrowDown' : 'ArrowUp')];
      }
    } else if (b.state === 'CLIMBING') {
      const z = climb.zones[climb.currentZoneIdx];
      space = !!z && Math.abs(climb.progress - z.pos) < z.width - 1;
    } else if (b.state === 'ALIGNING' && !align.locked) {
      const az = ((align.targetAz - align.azimuth + 540) % 360) - 180, el = align.targetEl - align.elevation;
      if (Math.abs(az) > 4) keys.push(az > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (Math.abs(el) > 2) keys.push(el > 0 ? 'ArrowUp' : 'ArrowDown');
      space = !keys.length && align.signal > -62;
    } else if (b.state === 'NEGOTIATING' && negotiate.phase === 'bidding') {
      space = Math.abs(negotiate.cursor - negotiate.sweetSpot) < negotiate.sweetWidth / 2 - 2;
    } else if (b.state === 'LEVEL_CLEAR' || b.state === 'GAME_OVER') break;
    b.hold(space && i % 2 ? [...keys, 'Space'] : keys);
    b.frame(hz);
  }
  b.hold([]);
  assert.strictEqual(G.level, level);
  return b.state;
}

const FULL = JSON.stringify({ cityStars: Array(10).fill(3), unlockedCities: Array(10).fill(true), careerXP: 900, careerLevel: 2, helpSeen: true, lang: 0 });

// 1. Whole campaign from the menu, storage blocked, at two refresh rates and all four camera angles
for (const [hz, seed] of [[60, 1], [144, 7]]) {
  const b = boot({ blocked: true, seed }), { G } = b;
  const render = b.g.render; let n = 0;
  b.g.render = () => { if (n++ % 40 === 0) render(); }; // drawing is slow and does not affect the simulation
  b.press('ArrowRight', hz); // saves the language: used to freeze the game
  b.press('Enter', hz);
  assert.strictEqual(b.state, 'INSTRUCTIONS', 'first play shows the help');
  b.press('Escape', hz);
  let hearts = 0, gameOvers = 0;
  for (let level = 1; level <= 30;) {
    assert.strictEqual(b.state, 'PLAYING'); assert.strictEqual(G.level, level);
    for (let r = 0; r < level % 4; r++) b.press('KeyQ', hz);
    const before = G.lives, end = play(b, hz);
    hearts += before - G.lives;
    if (end === 'LEVEL_CLEAR') {
      level++;
      b.press('Enter', hz);
      if (level <= 30 && level % 3 === 1) b.press('Enter', hz); // city select offers the new city
    } else {
      assert.strictEqual(end, 'GAME_OVER', `level ${level} stuck in ${end}`);
      assert(++gameOvers < 5, 'too many game overs');
      b.press('Enter', hz);
      while (b.g.titleItems()[G.titleSelection] !== 'continueGame') b.press('ArrowDown', hz);
      b.press('Enter', hz);
    }
  }
  assert.deepStrictEqual([...G.cityStars], Array(10).fill(3));
  console.log(`ok  30 levels at ${hz} Hz, storage blocked (hearts lost: ${hearts}, game overs: ${gameOvers})`);
}

// 2. Altered saves are repaired
for (const save of ['{oops', '7', '{"fxReduced":"x"}', '{"cityStars":[-1],"lang":9}', '{"unlockedCities":7,"cityStars":"x","lang":1.5,"careerLevel":"a","hiScore":{}}', '{"cityStars":[9,null],"careerLevel":1e9,"careerXP":-4}']) {
  const b = boot({ save }), { G } = b;
  assert([0, 1, 2].includes(G.lang) && G.cityStars.length === 10 && G.cityStars.every(s => [0, 1, 2, 3].includes(s)) && G.unlockedCities[0] === true, save);
  assert(G.careerLevel >= 1 && G.careerLevel <= 30 && G.careerXP >= 0 && Number.isFinite(G.hiScore), save);
  b.g.playLevel(0, G.cityStars[0] % 3); b.frame(); b.press('Escape'); b.frame();
  assert.strictEqual(b.state, 'PLAYING', save);
}
console.log('ok  altered saves');

// 2b. Reduced effects follow the system until the player chooses in the menu; the choice survives a reload
for (const system of [false, true]) {
  const b = boot({ system }); assert.strictEqual(b.FX.reduced, system);
  b.press('ArrowRight'); assert.strictEqual(JSON.parse(b.store.wisprunner_save).fxReduced, null, 'other saves do not freeze it');
  b.press('ArrowUp'); b.press('Enter'); assert.strictEqual(b.FX.reduced, !system);
  assert.strictEqual(boot({ system, save: b.store.wisprunner_save }).FX.reduced, !system);
}
console.log('ok  reduced effects');

// 2c. ?lang= from the linking page: opens in it, a saved choice wins, and only a choice is saved
{
  const lang = (search, save) => boot({ search, save }).G.lang, saved = b => JSON.parse(b.store.wisprunner_save);
  ['en', 'es', 'pt'].forEach((l, i) => { assert.strictEqual(lang('?lang=' + l), i); assert.strictEqual(boot({ search: '?lang=' + l, blocked: true }).G.lang, i); });
  for (const s of ['', '?lang=', '?lang=fr', '?lang=es-MX', '?lang=__proto__', '?lang=%E0%A4%A', '?x=en']) assert.strictEqual(lang(s), 1, s);
  let b = boot({ search: '?lang=en' }); b.press('Enter'); b.press('Escape'); // starting a game saves, without choosing a language
  assert(saved(b).helpSeen && !('lang' in saved(b))); assert.strictEqual(lang('', b.store.wisprunner_save), 1); assert.strictEqual(lang('?lang=pt', b.store.wisprunner_save), 2);
  for (const [pick, want] of [[b => b.press('ArrowRight'), 1], [b => b.press('ArrowLeft'), 2], [b => b.els.langButton.onclick({}), 1]]) {
    b = boot({ search: '?lang=en' }); pick(b); assert.strictEqual(saved(b).lang, want); // Spanish too, once it is chosen
    b = boot({ search: '?lang=en', save: b.store.wisprunner_save }); assert.strictEqual(b.G.lang, want);
    b.press('ArrowUp'); b.press('Enter'); assert.strictEqual(lang('?lang=en', b.store.wisprunner_save), want, 'later saves keep the choice');
  }
  // <html lang> follows the game: at start, from the link or the save, and on every change
  const tag = b => b.g.document.documentElement.lang;
  assert.deepStrictEqual(['', '?lang=en', '?lang=pt'].map(search => tag(boot({ search }))), ['es', 'en', 'pt']); assert.strictEqual(tag(boot({ search: '?lang=pt', save: '{"lang":0}' })), 'en');
  b = boot({ search: '?lang=en' }); assert.deepStrictEqual([1, 2, 3].map(() => { b.press('KeyL'); return tag(b); }), ['es', 'pt', 'en']);
  assert.deepStrictEqual([lang('?lang=pt', '{"lang":0}'), lang('?lang=en', '{"lang":2}'), lang('?lang=en', '{"lang":1}'), lang('', '{"lang":1}')], [0, 2, 0, 1], 'older saves');
}
console.log('ok  language from the link');

// 3. New Game asks before erasing; finished levels can be replayed
{
  const b = boot({ save: FULL }), { G } = b;
  b.press('Enter'); assert.strictEqual(b.state, 'CONFIRM_NEW');
  b.press('Enter'); assert.strictEqual(b.state, 'TITLE'); assert.strictEqual(G.cityStars[9], 3);
  b.press('ArrowDown'); b.press('ArrowDown'); b.press('Enter'); assert.strictEqual(b.state, 'CITY_SELECT');
  b.press('ArrowUp'); b.press('Enter'); assert.strictEqual(G.level, 1);
  b.press('KeyP'); b.press('KeyM'); assert.strictEqual(b.state, 'TITLE');
  b.press('Enter'); b.press('ArrowRight'); b.press('Enter');
  assert.deepStrictEqual([G.level, G.careerLevel, G.careerXP, G.cityStars[9], G.unlockedCities[1]], [1, 1, 0, 0, false]);
  assert.strictEqual(JSON.parse(b.store.wisprunner_save).cityStars[0], 0);
  console.log('ok  menus');
}

// 4. Hearts: running out of time costs one and retries; a storm costs at most one, only when exposed
{
  const b = boot({ save: FULL }), { G } = b;
  b.g.startLevel(9, 2);
  for (const left of [2, 1]) { G.timer = 0.01; b.frame(); b.frame(); assert.deepStrictEqual([b.state, G.lives, G.level], ['PLAYING', left, 30]); assert(G.timer > 60); }
  G.timer = 0.01; b.frame(); b.frame(); assert.strictEqual(b.state, 'GAME_OVER');
  const storm = () => { G.weather = 'lightning'; G.weatherTimer = 1e9; G.strikeGrace = 3; };
  G.lives = 3; b.g.startLevel(9, 2); G.timer = 1e9; G.competitors = []; storm();
  for (let i = 0; i < 9000; i++) b.frame();
  assert.strictEqual(G.lives, 3, 'safe on the ground');
  b.g.startClimb(G.installPoints[0]);
  for (let i = 0; i < 9000; i++) b.frame();
  assert.deepStrictEqual([b.state, G.lives], ['ALIGNING', 2]);
  console.log('ok  hearts');
}

// 5. Pause while climbing; keys released on blur
{
  const b = boot({ save: FULL }), { G, climb } = b;
  b.g.startLevel(0, 0); b.down('ArrowDown'); b.frame();
  b.g.startClimb(G.installPoints[0]);
  for (const key of ['Escape', 'KeyP']) {
    b.press(key); assert.strictEqual(b.state, 'PAUSED');
    const p = climb.progress; for (let i = 0; i < 60; i++) b.frame(); assert.strictEqual(climb.progress, p);
    b.press(key); assert.strictEqual(b.state, 'CLIMBING');
  }
  b.on.blur(); assert.strictEqual(b.state, 'PAUSED'); assert(!G.keys.ArrowDown);
  console.log('ok  pause and blur');
}

// 6. Arrows follow the screen at every camera angle
{
  const b = boot({ save: FULL }), { G, tech, isoToScreen } = b;
  const want = { ArrowUp: [1, -1], ArrowRight: [1, 1], ArrowDown: [-1, 1], ArrowLeft: [-1, -1] };
  for (let rot = 0; rot < 4; rot++) for (const key in want) {
    b.g.startLevel(0, 0); G.rotation = rot; tech.x = tech.y = 5;
    b.press(key);
    const from = isoToScreen(5, 5), to = isoToScreen(tech.x, tech.y);
    assert.deepStrictEqual([Math.sign(to.sx - from.sx), Math.sign(to.sy - from.sy)], want[key], `${key} at rotation ${rot}`);
  }
  console.log('ok  arrows at 4 rotations');
}

// 7. Typing MICHELADA on the title adds 5 dB without its H opening the help or its L changing the language
{
  const b = boot({ save: FULL }), { G, align } = b;
  align.azimuth = align.targetAz + 20; align.elevation = align.targetEl;
  const before = b.g.calcSignal();
  for (const key of 'michelada') { b.on.keydown({ key, code: 'Key' + key.toUpperCase(), preventDefault() {} }); b.frame(); b.up('Key' + key.toUpperCase()); }
  assert.deepStrictEqual([b.state, G.lang], ['TITLE', 0]);
  assert(Math.abs(b.g.calcSignal() - before - 5) < 1e-9);
  assert.deepStrictEqual([...G.notifications].map(n => n.text), [b.STRINGS.eeMichelada[0]]);
  b.press('KeyL'); assert.strictEqual(G.lang, 1, 'L alone still changes the language');
  b.press('KeyH'); assert.strictEqual(b.state, 'INSTRUCTIONS', 'H alone still opens the help');
  console.log('ok  MICHELADA +5 dB');
}

// 8. Every text has its letters in the bitmap font and fits its place in the three languages
{
  const { STRINGS, CITY_DATA, GLYPHS, MARKS, textWidth } = boot();
  const all = [...Object.values(STRINGS).flat(), ...CITY_DATA.flatMap(c => [...c.name, ...c.subtitle, ...c.tip])];
  for (const ch of new Set(all.join(''))) { const [base, mark] = ch.normalize('NFD'); assert(GLYPHS[ch] || (/[ -~]/.test(base) && (!mark || MARKS[mark])), `no glyph for ${ch}`); }
  const fits = (key, width, o) => STRINGS[key].forEach(t => assert(textWidth(t, o) <= width, `${key} too wide: ${t} (${textWidth(t, o)} > ${width})`));
  for (const key in STRINGS) if (/^instr[A-Z]/.test(key)) fits(key, 820);
  for (const key of ['newGame', 'continueGame', 'quickCity', 'instructions', 'credits', 'fxFull', 'fxReduced']) fits(key, 300, { b: 1 });
  for (const key of ['press', 'back', 'selectCity']) fits(key, 296);
  for (const key of ['alignTitle', 'signalStrength', 'lockAntenna']) fits(key, 276);
  CITY_DATA.forEach(c => c.name.forEach(n => assert(textWidth(n, { b: 1 }) <= 296, n)));
  fits('levelClear', 580, { s: 2 }); fits('gameOver', 500, { s: 2 }); fits('allExcellent', 540); fits('eeMichelada', 944, { b: 1 }); fits('copyright', 840); fits('eraseConfirm', 590); fits('climbPrompt', 344); fits('windWarn', 312); fits('target', 272); fits('locked', 200, { b: 1 }); fits('cleared', 200); fits('climbMiss', 200, { b: 1 }); for (const key of ['tooLow', 'tooHigh']) fits(key, 200, { b: 1 });
  console.log('ok  texts');
}

// 9. A missed offer: cursor and zone stand still for the pause, SPACE is ignored, and play resumes exactly where it was
{
  const b = boot({ save: FULL }), { G, negotiate, MISS_PAUSE } = b, frames = Math.round(MISS_PAUSE * 60);
  b.g.startLevel(3, 1); const pt = G.installPoints[0]; pt.takenByCompetitor = 'JAMMER'; b.g.startNegotiation(pt);
  for (let n = 1; n <= 3; n++) {
    while (Math.abs(negotiate.cursor - negotiate.sweetSpot) < 20) b.frame();
    b.down('Space'); b.frame(); b.up('Space');
    const { cursor, cursorDir, sweetSpot } = negotiate, timer = G.timer;
    assert.deepStrictEqual([negotiate.attempts, negotiate.phase, G.notifications.length], [n, 'bidding', 0]);
    for (let i = 0; i < frames - 1; i++) { if (i === 5) b.down('Space'); if (i === 7) b.up('Space'); b.frame(); assert.deepStrictEqual([negotiate.cursor, negotiate.sweetSpot, negotiate.attempts], [cursor, sweetSpot, n], 'frozen'); }
    b.frame(); b.frame();
    assert.strictEqual(G.timer, timer, 'the level clock does not pay for the pause');
    if (n < 3) { b.frame(); assert(Math.abs(negotiate.sweetSpot - sweetSpot) <= 7.5 && negotiate.cursor !== cursor && negotiate.cursorDir === cursorDir); }
    else assert.deepStrictEqual([negotiate.phase, negotiate.won, negotiate.sweetSpot], ['result', false, sweetSpot]);
  }
  for (let i = 0; i < 100; i++) b.frame();
  assert.strictEqual(b.state, 'PLAYING'); assert.strictEqual(pt.takenByCompetitor, 'JAMMER');
  // leaving during the pause and coming back starts clean
  b.g.startNegotiation(pt); while (Math.abs(negotiate.cursor - negotiate.sweetSpot) < 20) b.frame();
  b.press('Space'); b.press('Escape'); assert.strictEqual(b.state, 'PLAYING'); b.g.startNegotiation(pt); assert.deepStrictEqual([negotiate.freeze, negotiate.attempts], [0, 0]);
  console.log('ok  missed offer');
}

// 10. Aligning brings the rooftop left of the panel; a missed climb slips back 8 as always and shows it
{
  const b = boot({ save: FULL }), { G, climb, align } = b;
  for (let rot = 0; rot < 4; rot++) {
    b.g.startLevel(9, 2); G.rotation = rot; G.weatherDelay = 1e9; const pt = G.installPoints.reduce((p, q) => q.floors > p.floors ? q : p);
    b.g.startClimb(pt); climb.progress = 20; while (Math.abs(climb.progress - climb.zones[climb.currentZoneIdx].pos) < climb.zones[climb.currentZoneIdx].width + 1) b.frame();
    const p = climb.progress; b.down('Space'); b.frame(); b.up('Space'); assert(Math.abs(climb.progress - (p + 0.3 - 8)) < 1e-9 && climb.miss > 0);
    climb.progress = 1e3; for (let i = 0; i < 90; i++) b.frame();
    const roof = b.isoToScreen(pt.x, pt.y, pt.floors); assert(b.state === 'ALIGNING' && Math.hypot(roof.sx - 330, roof.sy - 300) < 8, `roof at ${roof.sx},${roof.sy}`);
  }
  console.log('ok  climb miss and rooftop camera');
}

// 11. The window scale: free below 1x, then 1x, 1.5x and 2x only; hard pixels only when they map evenly
for (const [width, height, dpr, k, crisp] of [[480, 320, 1, 0.5, true], [700, 640, 1, 700 / 960, false], [960, 640, 1, 1, true], [1300, 900, 2, 1, true], [1440, 960, 1, 1.5, true], [1920, 1080, 1, 1.5, true], [2560, 1440, 1, 2, true], [5000, 5000, 1, 2, true]]) {
  const { els } = boot({ width, height, dpr });
  assert.strictEqual(els.gameWrapper.style.transform, `scale(${k})`); assert.strictEqual(els.gameCanvas.style.imageRendering, crisp ? 'pixelated' : 'auto', `${width}x${height}@${dpr}`);
}
console.log('ok  window scale');
