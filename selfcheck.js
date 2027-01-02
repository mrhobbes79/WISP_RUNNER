// Self-check for wisp_runner_2.html. No dependencies:  node selfcheck.js
// Runs the real game loop with a fake DOM and real key events, with localStorage blocked:
// a bot starts a new game from the menu and plays all 30 levels.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, 'wisp_runner_2.html'), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
assert(!/https?:\/\//.test(html), 'the game must not load anything from the network');

function boot({ save, blocked, system = false, seed = 1, width = 960, height = 640, dpr = 1, search = '', store = { wisprunner_save: save } } = {}) {
  const on = {};
  const grad = { addColorStop() {} };
  const ctx2d = new Proxy({}, {
    get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 50 }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /Gradient$/.test(k) ? () => grad : () => {},
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const els = {};
  const g = {
    console, URLSearchParams, location: { search }, setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, innerWidth: width, innerHeight: height, devicePixelRatio: dpr,
    navigator: { getGamepads: () => g.pads }, pads: [], KeyboardEvent: function (type, o) { return { type, preventDefault() {}, ...o }; },
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [g.today ?? Date.now()])); } },
    performance: { now: () => g.now }, now: 0, matchMedia: () => ({ matches: system }),
    requestAnimationFrame: f => { g.raf = f; },
    addEventListener: (e, f) => { on[e] = f; },
    document: { documentElement: { style: {} }, dispatchEvent: e => on[e.type](e), addEventListener: (e, f) => { on[e] = f; }, getElementById: id => els[id] ??= { style: {}, getContext: () => ctx2d }, createElement: () => ({ style: {}, getContext: () => ctx2d }) },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
  };
  g.window = g;
  if (blocked) Object.defineProperty(g, 'localStorage', { get() { throw new Error('SecurityError'); } });
  vm.createContext(g);
  vm.runInContext(`{ let s = ${seed}; Math.random = () => (s = s * 48271 % 2147483647) / 2147483647; }`, g);
  vm.runInContext(code + '\n;globalThis.x = { G, STATES, tech, align, climb, negotiate, isoToScreen, FX, STRINGS, CITY_DATA, GLYPHS, MARKS, textWidth, MISS_PAUSE, booth };', g);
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
  for (let n = 1; n < 5; n++) fits('boothStep' + n, 720, { s: 2, b: 0 });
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

// 12. Booth mode
const stand = {
  key: 'boothWispRunner',
  own: { wisprunner_save: FULL },
  turnStates: ['PLAYING', 'CLIMBING', 'ALIGNING', 'NEGOTIATING', 'PAUSED', 'INSTRUCTIONS', 'LEVEL_CLEAR'],
  boot({ store = {}, search = '?booth=1&lang=es', blocked, now }) {
    const used = [], spy = new Proxy(store, { get: (t, k) => (used.push(k), t[k]), set: (t, k, v) => (used.push(k), t[k] = v, true) });
    const b = boot({ store: spy, search, blocked }), { G, STATES, g } = b; g.today = now; g.render = () => {}; g.startBGM = () => { G.musicPlaying = true; }; // no audio here, only whether it is on
    const dirty = ['CLIMBING', 'ALIGNING', 'NEGOTIATING'];
    return {
      b0: b, booth: b.booth, used, fire: (type, e) => b.on[type]({ preventDefault() {}, ...e }), step: n => { for (let i = 0; i < n; i++) b.frame(); }, lang: () => ['EN', 'ES', 'PT'][G.lang], setScore: n => { G.score = n; }, end: () => g.gameOver(),
      keep() { G.lives = 3; if (this.stay && b.state !== this.stay && dirty.includes(this.stay)) this.goto(this.stay); },
      goto(state) {
        const pt = G.installPoints[0]; pt.done = false; G.installed = 0; this.stay = state;
        if (state === 'CLIMBING') g.startClimb(pt); else if (state === 'NEGOTIATING') { pt.takenByCompetitor = 'JAMMER'; g.startNegotiation(pt); }
        else if (state === 'ALIGNING') { g.startClimb(pt); b.climb.progress = 1e3; this.step(1); } else if (state === 'LEVEL_CLEAR') g.levelComplete();
        else { G.pausedState = STATES.PLAYING; G.prevState = STATES.PAUSED; G.state = STATES[state]; }
      },
      combo(n = 125) { for (const code of ['ControlLeft', 'ShiftLeft', 'KeyB']) this.fire('keydown', { code, key: code, ctrlKey: true, shiftKey: true }); this.step(n); for (const code of ['KeyB', 'ShiftLeft', 'ControlLeft']) this.fire('keyup', { code }); },
      title: () => b.state === 'TITLE' && !G.musicPlaying, paused: () => b.state === 'PAUSED', cheats: () => G.eeWispaSpeed || G.eeMicheladaBoost, now: t => { g.today = t; }, pads: p => { g.pads = p; },
    };
  },
};
// BOOTH MODE: the same checks in Spectrum Kong and WISP Runner; `stand` adapts each game
{
  const DAY = 86400000, T0 = new Date(2027, 2, 10, 12).getTime(), KEY = stand.key;
  const open = (o = {}) => {
    const s = stand.boot({ now: T0, ...o }); s.b = s.booth;
    s.tap = (code, key = code, more = {}) => { s.fire('keydown', { code, key, ...more }); s.step(2); s.fire('keyup', { code, key }); };
    s.begin = () => { s.tap('KeyJ', 'j'); s.step(60); s.tap('KeyJ', 'j'); assert.strictEqual(s.b.phase, 'play'); return s; };
    s.finish = score => { s.begin(); s.setScore(score); s.end(); s.step(61); assert.strictEqual(s.b.phase, 'over'); return s; };
    s.sign = () => { s.tap('KeyJ', 'j'); s.step(60); };
    s.names = date => s.b.board(date).map(r => r.name + r.score).join(' ');
    return s;
  };
  // The player's own saves: not read, not written. Without the switch there is no booth at all
  {
    const own = stand.own, store = { ...own }, s = open({ store }); s.finish(500); s.sign(); s.tap('KeyZ', 'z'); s.tap('Enter'); s.step(1900);
    assert.deepStrictEqual({ ...store, [KEY]: undefined }, { ...own, [KEY]: undefined }); assert.deepStrictEqual([...new Set(s.used)], [KEY]); assert.strictEqual(s.names(), 'ZAA500');
    for (const search of ['', '?lang=es', '?booth=0', '?booth=']) { const off = stand.boot({ search, store: { ...own } }); off.step(5); assert.strictEqual(off.booth, null, search); assert(!off.used.includes(KEY), search); }
    const broken = open({ blocked: true }); broken.finish(500); broken.sign(); broken.tap('Enter'); assert.deepStrictEqual([broken.b.saved, broken.names(), broken.b.phase], [false, 'AAA500', 'attract']);
    for (const junk of ['{oops', '7', 'null', '{"rev":1}', '{"rev":1,"days":{"2027-03-10":[{"name":"<b>","score":9},{"name":"OKK","score":"x"},null],"__proto__":[]}}']) assert.strictEqual(open({ store: { [KEY]: junk } }).names(), '', junk);
    console.log('ok   booth: own saves untouched, off without the switch');
  }
  // One clock of 150 s, whatever the player does
  for (const state of stand.turnStates) {
    const s = open().begin(); s.step(10); s.goto(state); let n = 12;
    s.fire('keydown', { code: 'F13', key: 'F13' }); // a held key: never idle
    while (s.b.phase === 'play' && n < 20000) { s.keep(); s.step(1); n++; }
    assert(n >= 8995 && n <= 9005, `${state}: ${n} steps`); assert(s.b.timeUp); s.fire('keyup', { code: 'F13', key: 'F13' });
  }
  console.log(`ok   booth: 150 s in ${stand.turnStates.join(', ')}`);
  // 30 s without keys: attract, in the language of the launcher, from every screen. A finished turn stays as AAA; one left halfway does not count
  {
    const screens = { attract: s => s, help: s => { s.tap('KeyJ', 'j'); return s; }, over: s => s.finish(700), initials: s => { s.finish(700); s.sign(); return s; }, staff: s => { s.begin(); s.combo(); assert(s.b.staff); return s; } };
    for (const state of stand.turnStates) screens[state] = s => { s.begin(); s.setScore(700); s.goto(state); return s; };
    for (const name in screens) {
      const s = open(); s.tap('ArrowRight'); assert.strictEqual(s.lang(), 'PT'); screens[name](s); s.tap('F13'); // the last key
      const phase = s.b.phase; s.step(1780); assert.strictEqual(s.b.phase, phase, `${name} left early`); assert.strictEqual(s.lang(), 'PT');
      s.step(25); assert.deepStrictEqual([s.b.phase, s.lang(), s.b.staff, s.title()], ['attract', 'ES', null, true], name);
      assert.strictEqual(s.names(), name === 'over' || name === 'initials' ? 'AAA700' : '', name);
    }
    const s = open().finish(700); s.fire('keydown', { code: 'KeyX', key: 'x' }); for (let i = 0; i < 1900; i++) { s.fire('keydown', { code: 'KeyX', key: 'x', repeat: true }); s.step(1); } assert.strictEqual(s.b.phase, 'attract', 'something lying on the keyboard');
    console.log(`ok   booth: 30 s idle in ${Object.keys(screens).join(', ')}`);
  }
  // Top five, ties below, arrows only, and a new day starts empty with the old one still readable
  {
    const store = {}, s = open({ store });
    for (const n of [500, 400, 300, 200, 100]) { s.finish(n); s.tap('KeyJ', 'j'); for (let i = 0; i < 5; i++) s.tap('Space'); assert.deepStrictEqual([s.b.phase, s.b.slot], ['initials', 0], 'still hitting SPACE'); s.step(60); s.tap('ArrowUp'); s.tap('ArrowRight'); s.tap('ArrowDown'); s.tap('Space'); s.tap('ArrowDown'); s.tap('Space'); assert.strictEqual(s.b.phase, 'attract'); }
    assert.strictEqual(s.names(), 'B99500 B99400 B99300 B99200 B99100');
    for (const n of [50, 100]) { s.finish(n); s.tap('KeyJ', 'j'); assert.strictEqual(s.b.phase, 'attract', 'sixth'); }
    s.finish(400); assert.strictEqual(s.b.rank(), 3); s.sign(); for (const c of 'r2d') s.tap('Key', c); assert.strictEqual(s.b.withPlayer().map(r => r.name).join(), 'B99,B99,R2D,B99,B99'); s.tap('Enter'); assert.strictEqual(s.b.lit(), 2); s.step(480); assert.strictEqual(s.b.lit(), -1); assert.strictEqual(s.names(), 'B99500 B99400 R2D400 B99300 B99200');
    assert.strictEqual(open({ store }).names(), s.names(), 'after a restart');
    s.now(T0 + DAY); s.step(1); assert.strictEqual(s.names(), ''); s.finish(10); s.sign(); s.tap('Enter');
    assert.deepStrictEqual([s.names(), s.b.dates().join(), s.names('2027-03-10').length], ['AAA10', '2027-03-11,2027-03-10', 34]);
    // Staff panel: 2 s, two ENTERs, only today
    s.combo(100); assert(!s.b.staff); s.combo(); assert(s.b.staff); s.tap('ArrowLeft'); assert.strictEqual(s.b.staff.day, 1);
    s.tap('ArrowDown'); s.tap('Enter'); s.tap('ArrowDown'); s.tap('ArrowDown'); s.tap('Enter'); assert.strictEqual(s.names(), 'AAA10', 'one ENTER, twice interrupted'); s.tap('ArrowLeft'); s.tap('Enter'); assert.deepStrictEqual([s.b.staff.sure, s.b.staff.day], [true, 0], 'what will be cleared is on screen'); s.tap('Enter'); assert.deepStrictEqual([s.names(), s.names('2027-03-10').length], ['', 34]);
    s.tap('Escape'); assert.deepStrictEqual([s.b.staff, s.b.phase], [null, 'attract']);
    s.begin(); const c = s.b.clock; s.combo(); const frozen = s.b.clock; s.step(300); assert.strictEqual(s.b.clock, frozen); s.tap('Enter'); s.step(5); assert(s.b.clock < frozen && s.b.phase === 'play' && frozen < c);
    console.log('ok   booth: board, initials, new day, staff panel');
  }
  // Typed codes do nothing; the gamepad presses the same keys
  {
    for (const code of ['WISPA', 'MICHELADA', 'CAMBALACHE']) { const s = open(); for (const ch of code) s.tap('Key' + ch, ch.toLowerCase()); assert(!s.cheats(), code); }
    const s = open(), press = (i, axes = [0, 0]) => { s.pads([{ buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: k === i })), axes }]); s.step(3); s.pads([]); s.step(3); };
    press(8); assert.strictEqual(s.b.phase, 'help'); s.step(60); press(0); assert.strictEqual(s.b.phase, 'play');
    press(9); assert(s.paused()); press(9); assert(!s.paused());
    s.setScore(900); s.end(); s.step(61); press(0); s.step(60); assert.match(s.b.hint(), /A: siguiente/); press(-1, [0, -1]); press(0); press(13); press(0); assert.deepStrictEqual([s.b.phase, s.b.slot], ['initials', 2]); assert.match(s.b.hint(), /A: guardar/); s.tap('ArrowUp'); assert.match(s.b.hint(), /ENTER guarda/); press(13); press(0); assert.strictEqual(s.names(), 'B9A900'); assert(!s.b.padUsed);
    // A stuck modifier blocks for 5 s, then anybody can play; the staff panel still opens and its B starts nothing
    for (const [code, flag] of [['ControlLeft', 'ctrlKey'], ['AltLeft', 'altKey'], ['MetaLeft', 'metaKey']]) {
      const s = open(), on = { [flag]: true }; s.fire('keydown', { code, key: code, ...on }); s.step(10); s.tap('KeyJ', 'j', on); assert.strictEqual(s.b.phase, 'attract', code); s.step(300);
      if (flag === 'ctrlKey') { s.fire('keydown', { code: 'ShiftLeft', key: 'Shift', ...on, shiftKey: true }); s.fire('keydown', { code: 'KeyB', key: 'B', ...on, shiftKey: true }); assert.strictEqual(s.b.phase, 'attract'); s.step(125); assert(s.b.staff); s.fire('keyup', { code: 'KeyB' }); s.fire('keyup', { code: 'ShiftLeft' }); s.tap('Enter', 'Enter', on); assert(!s.b.staff); }
      s.tap('KeyJ', 'j', on); s.step(60); s.tap('KeyJ', 'j', on); assert.strictEqual(s.b.phase, 'play', code); s.step(1805); assert.strictEqual(s.b.phase, 'attract', code + ' is not a visitor');
    }
    console.log('ok   booth: codes off, gamepad, stuck modifiers');
  }
}

// 13. Booth mode: the bot plays one turn. Levels follow one another with the same clock, and nothing of the turn reaches the next one
{
  const s = stand.boot({}), b = s.b0, { G } = b; b.press('KeyJ'); s.step(60); b.press('KeyJ');
  assert.strictEqual(play(b), 'LEVEL_CLEAR'); const left = s.booth.clock; s.step(245); assert.deepStrictEqual([b.state, G.level, G.timer], ['PLAYING', 2, Math.ceil(s.booth.clock / 60)]); assert(s.booth.clock === left - 245);
  for (G.cityIdx = 0; G.cityIdx < 9;) { const c = G.cityIdx; b.g.startLevel(c, 2); b.g.levelComplete(); s.step(245); assert.deepStrictEqual([b.state, G.cityIdx, G.levelInCity], ['PLAYING', c + 1, 0]); s.booth.clock = 9000; s.fire('keydown', { code: 'KeyZ', key: 'z' }); s.fire('keyup', { code: 'KeyZ', key: 'z' }); }
  b.g.gameOver(); s.step(62); b.press('KeyJ'); s.step(60); b.press('Enter'); assert.strictEqual(s.booth.phase, 'attract'); b.press('KeyJ'); assert.deepStrictEqual([G.score, G.level, G.careerXP, G.lives], [0, 1, 0, 3]);
  const wide = (key, width, o) => b.STRINGS && ['EN', 'ES', 'PT'].forEach((_, i) => { G.lang = i; const t = s.booth.text(key); assert(b.textWidth(t, o) <= width, `${key}: ${t}`); for (const ch of t) assert(b.GLYPHS[ch] || /[ -~]/.test(ch.normalize('NFD')[0]), ch); });
  for (const [key, width, o] of [['board', 324, { b: 1 }], ['any', 820, { s: 2 }], ['initials', 560], ['hint', 560], ['padHint', 560], ['padLast', 560],  ['timeUp', 480, { b: 1 }], ['staff', 480, { b: 1 }], ['back', 460, { b: 1 }], ['clear', 460, { b: 1 }], ['sure', 460, { b: 1 }], ['close', 540], ['stop', 540], ['unsaved', 490, { b: 1 }]]) wide(key, width, o);
  console.log('ok   booth: chained levels, clean next turn, texts');
}
