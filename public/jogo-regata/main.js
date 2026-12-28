// Ciclo do jogo: cena, câmaras, comandos, HUD, minimapa e som.
import * as THREE from 'three';
import { Race, D, KN, wrap, clamp, depth, fwd, LINE, MARK_W, MARK_L, BANKS, SHORE_W, SHORE_E, PLAYER } from './sim.js';
import { makeBoat } from './boat.js';
import { makeWorld } from './world.js';
import { makeOcean, loadOceanTextures, skyEnvironment, waveH, SUN } from './ocean.js';
import { makePost } from './post.js';
import { makeTV } from './tv.js';
import { makeAudio } from './audio.js';
import { LEVELS, makeGovernor, makeMeter } from './quality.js';

const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
$('view').addEventListener('webglcontextlost', () => { window.__stop = true; }); $('view').addEventListener('webglcontextrestored', () => location.reload()); // o telemóvel pode tirar a placa gráfica a uma página em segundo plano
const PHONE = matchMedia('(pointer:coarse)').matches;
let pixelRatio = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 6000);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } } };
const opts = Object.assign({ rivals: 5, wind: 12, tide: 0.5, laps: 1, level: 1, sound: 1, countdown: 30, tv: 1, graf: 2, meter: 0 }, JSON.parse(store.get('vouga-opts') || '{}'));
opts.tide = Math.sign(opts.tide) * 0.5;
if (new URLSearchParams(location.search).has('teste') || 'medidor' in document.documentElement.dataset) opts.meter = 1; // página de teste: medidor sempre à vista ao abrir
const tex = await loadOceanTextures(renderer);
scene.environment = skyEnvironment(renderer, tex.sky);
const sun = new THREE.DirectionalLight(0xfff0d6, 2.6);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const world = makeWorld(scene);
const ocean = makeOcean(renderer, scene, tex);
let post = null, level = 0;
const tv = makeTV($('tv'), ocean);
const audio = makeAudio();


// ---------- barcos ----------
const playerView = makeBoat({ player: true, deck: '#efdfc0', label: PLAYER.name, number: PLAYER.sail.replace('-', ' ') });
scene.add(playerView.group);
const rivalViews = new Map();                 // um modelo por barco, criado quando entra numa regata
const shirts = [0x1f4f8a, 0xf0efea, 0xb8232a, 0x20262e, 0x2e6b46, 0xd8d2c0];
function rivalView({ id: i, name, sail, color, year }) {
  if (!rivalViews.has(sail)) {
    const look = k => ({ shirt: shirts[(i + k * 2) % shirts.length], vest: [0x2b2f36, 0xa8232a, 0x46505c][(i + k) % 3], skin: [0xb98263, 0xc99272, 0xa87356][(i + k) % 3], cap: shirts[(i * 2 + k + 3) % shirts.length], bare: (i + k * 2) % 5 < 2, hair: [0x2a211b, 0x4a3524, 0x8b8a86, 0x17130f][(i * 3 + k) % 4], shades: (i + k) % 3 !== 0, shorts: [0x1a2130, 0x23262b, 0x39424f][(i + k) % 3] });
    const light = new THREE.Color(color).getHSL({}).l > 0.6;
    rivalViews.set(sail, makeBoat({ color, wood: year < 1970, label: name, gold: light ? '#27406e' : '#ecd9a0', number: sail, crew: [look(0), look(1), look(2)] }));
    rivalViews.get(sail).detail(level); scene.add(rivalViews.get(sail).group);
  }
  return rivalViews.get(sail);
}

// ---------- qualidade gráfica ----------
// graf: 2 automático (mede a fluidez e ajusta), 1 realista, 0 leve; nos três casos a resolução acompanha o aparelho
const RANGE = { 2: [0, PHONE ? 2 : 3], 1: [3, 3], 0: [0, 1] };
const meter = makeMeter(), saved = JSON.parse(store.get('vouga-nivel') || 'null');
const gov = makeGovernor({
  level: opts.graf === 1 ? 3 : opts.graf === 0 || PHONE ? Math.min(1, saved?.level ?? (navigator.deviceMemory <= 4 ? 0 : 1)) : saved?.level ?? 3, ratio: saved?.ratio, min: RANGE[opts.graf][0], max: RANGE[opts.graf][1], dpr: devicePixelRatio,
  apply(l, ratio) {
    level = l; pixelRatio = ratio; renderer.setPixelRatio(ratio); ocean.setLevel(l); for (const v of [playerView, ...rivalViews.values()]) v.detail(l);
    if (l > 1) post ??= makePost(renderer);
    const map = l > 1 ? 2048 : 1024; sun.castShadow = l > 0;
    if (sun.shadow.mapSize.x !== map) { sun.shadow.mapSize.set(map, map); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    if (opts.graf === 2) store.set('vouga-nivel', JSON.stringify({ level: l, ratio })); meter.settle(); resize();
  },
});
const GPU = (() => { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)).replace(/ANGLE \((.*)\)/, '$1').split(',').map(t => t.trim()).find(t => /mali|adreno|apple|powervr|xclipse|geforce|radeon|intel|swift/i.test(t))?.slice(0, 40) ?? ''; })();
const canvasSize = () => `${$('view').width} x ${$('view').height}`;

// ---------- estado ----------
let race, views = [], mode = 'menu', time = 0, camMode = 0, lockShown = false, banner = 0, resultTimer = 0;
const CAMS = ['Seguimento', 'Helicóptero', 'A bordo', 'Lateral', 'Tática'];
const orbit = { yaw: 0, pitch: 0, zoom: 1 };
const camPos = new THREE.Vector3(20, 8, 40), camAim = new THREE.Vector3(0, 2, 0);
let camPsi = -90 * D, heliYaw = -18 * D;

function newRace(demo = false) {
  race = new Race({ ...opts, countdown: demo ? 0.01 : opts.countdown, seed: demo ? 77 : window.__seed ?? ((Math.random() * 1e6) | 0) });
  if (demo) { race.player.auto = true; race.player.lane = 6; race.player.goT = 4; }
  rivalViews.forEach(v => (v.group.visible = false));
  views = race.boats.map((b, i) => (i === 0 ? playerView : rivalView(b)));
  views.forEach(v => (v.group.visible = true));
  if (rivalViews.size > 7) for (const [k, v] of rivalViews) if (!views.includes(v)) { v.dispose(); rivalViews.delete(k); }   // não guardar na memória barcos que já não correm
  world.marks.L.visible = opts.laps > 1;
  ocean.reset(); resultTimer = 0;
  $('log').textContent = '';
}

// ---------- comandos ----------
const keys = new Set(), touch = { ease: false, trim: false };
// roda do leme: ao girá-la, o leme vai atrás dela à mesma velocidade com que ia atrás das setas; largada, volta ao meio
const LOCK = 100 * D, wheel = { held: false, turn: 0, shown: null };
function act(name) {
  if (mode !== 'race' || !race) return;
  const b = race.player;
  if (name === 'tack') { race.tackOrGybe(b); say(Math.abs(b.twa) < 90 * D ? 'A virar de bordo!' : 'A cambar!'); }
  if (name === 'lock') { say(race.toggleLock(b) ? `Ângulo ao vento fixo a ${Math.abs(b.twa / D).toFixed(0)}°` : 'Ângulo livre'); }
  if (name === 'board') { b.boardDown = !b.boardDown; say(b.boardDown ? 'Patilhão em baixo' : 'Patilhão içado'); }
  if (name === 'auto') { b.autoTrim = !b.autoTrim; say(b.autoTrim ? 'Afinação automática das velas' : 'Afinação manual: caça com W, folga com S'); }
}
const nextCam = () => { camMode = (camMode + 1) % CAMS.length; orbit.yaw = orbit.pitch = 0; say('Câmara: ' + CAMS[camMode]); };
function setPause(p) { document.activeElement?.blur(); if (mode === 'race' && p) { mode = 'pause'; tv.clear(); audio.pause(true); show('pause'); } else if (mode === 'pause' && !p) { mode = 'race'; audio.pause(false); show(null); } }
addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code) && mode === 'race') e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Space') act('tack');
  if (e.code === 'KeyL') act('lock');
  if (e.code === 'KeyP') act('board');
  if (e.code === 'KeyT') act('auto');
  if (e.code === 'KeyC') nextCam();
  if (e.code === 'KeyF') setMeter(!opts.meter);
  if (e.code === 'KeyG') { setTV(!opts.tv); say(opts.tv ? 'Grafismo TV ligado' : 'Grafismo TV desligado'); }
  if (e.code === 'KeyM') { setSound(!opts.sound); say(opts.sound ? 'Som ligado' : 'Som desligado'); }
  if (e.code === 'Escape') setPause(mode === 'race');
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
for (const el of document.querySelectorAll('[data-hold]')) {
  const k = el.dataset.hold;
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); touch[k] = true; });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => (touch[k] = false));
}
{
  const el = $('wheel'); let id = null, last = null;
  const at = e => { const r = el.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2; return { x, a: Math.atan2(y, x), far: Math.hypot(x, y) > r.width * 0.16, R: r.width / 2 }; };
  el.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; el.setPointerCapture(id); last = at(e); wheel.held = true; wheel.turn = race.player.rudder * LOCK; el.classList.add('held'); });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const p = at(e); wheel.turn = clamp(wheel.turn + (p.far && last.far ? wrap(p.a - last.a) : (p.x - last.x) / p.R), -LOCK, LOCK); last = p; });   // junto ao centro conta só o movimento para os lados
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, e => { if (e.pointerId !== id) return; id = null; wheel.held = false; el.classList.remove('held'); });
}
function drawWheel(b) {
  const a = Math.round((wheel.held ? wheel.turn : b.rudder * LOCK) / D * 2) / 2; if (a === wheel.shown) return; wheel.shown = a;
  $('rim').style.transform = `rotate(${a}deg)`; $('wheel').setAttribute('aria-valuenow', Math.round(a / LOCK * D * 100));
}
for (const el of document.querySelectorAll('[data-act]')) el.addEventListener('click', () => { const a = el.dataset.act; a === 'cam' ? nextCam() : a === 'pause' ? setPause(true) : a === 'sound' ? setSound(!opts.sound) : act(a); el.blur(); });
const pointers = new Map();
$('view').addEventListener('pointerdown', e => { pointers.set(e.pointerId, [e.clientX, e.clientY]); $('view').setPointerCapture(e.pointerId); });
$('view').addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  if (pointers.size === 2) {
    const [o] = [...pointers].filter(([id]) => id !== e.pointerId).map(([, v]) => v);
    orbit.zoom = clamp(orbit.zoom * Math.hypot(p[0] - o[0], p[1] - o[1]) / Math.max(20, Math.hypot(e.clientX - o[0], e.clientY - o[1])), 0.45, 3);
  } else { orbit.yaw -= dx * 0.006; orbit.pitch = clamp(orbit.pitch + dy * 0.004, -0.25, 1.1); }
  p[0] = e.clientX; p[1] = e.clientY;
});
for (const ev of ['pointerup', 'pointercancel']) $('view').addEventListener(ev, e => pointers.delete(e.pointerId));
addEventListener('wheel', e => { if (e.target.id === 'view') e.preventDefault(); orbit.zoom = clamp(orbit.zoom * Math.exp(e.deltaY * 0.001), 0.45, 3); }, { passive: false }); // embebido, a roda faz zoom sem deslocar a página

// ---------- menu ----------
function show(id) {
  for (const s of ['menu', 'pause', 'results']) $(s).hidden = s !== id;
  $('hud').hidden = id !== null; zone();   // os painéis são transparentes: com um aberto, os comandos escondem-se
}
function setSound(on) {
  opts.sound = on ? 1 : 0; store.set('vouga-opts', JSON.stringify(opts)); audio.set(on);
  for (const b of document.querySelectorAll('.snd')) b.textContent = on ? 'Com som' : 'Sem som';
  for (const b of $('o-sound').children) b.setAttribute('aria-pressed', String(+b.value === opts.sound));
}
function setTV(on) { opts.tv = on ? 1 : 0; store.set('vouga-opts', JSON.stringify(opts)); for (const b of $('o-tv').children) b.setAttribute('aria-pressed', String(+b.value === opts.tv)); }
$('o-tv').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTV(+b.value === 1); }); setTV(!!opts.tv);
const pressed = (id, v) => { for (const b of $(id).children) b.setAttribute('aria-pressed', String(+b.value === +v)); };
function setMeter(on) { opts.meter = on ? 1 : 0; store.set('vouga-opts', JSON.stringify(opts)); pressed('o-meter', opts.meter); $('fps').hidden = !on; }
$('o-meter').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMeter(+b.value === 1); }); setMeter(!!opts.meter);
$('o-gfx').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || +b.value === opts.graf) return; opts.graf = +b.value; store.set('vouga-opts', JSON.stringify(opts)); pressed('o-gfx', opts.graf); gov.limits(...RANGE[opts.graf], opts.graf === 1 ? 3 : opts.graf === 0 || PHONE ? 1 : 3); });
pressed('o-gfx', opts.graf);
// ecrã inteiro: num telemóvel deitado, a barra do browser rouba muito espaço
$('full').hidden = !(PHONE && document.fullscreenEnabled);
$('full').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}));
let awake = null; const keepAwake = () => { if (PHONE && mode === 'race' && document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(l => { awake?.release(); awake = l; }).catch(() => {}); }; // o ecrã não se apaga a meio da regata
document.addEventListener('visibilitychange', () => { meter.settle(); keepAwake(); });
$('o-sound').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSound(+b.value === 1); });
$('p-sound').addEventListener('click', () => setSound(!opts.sound));
setSound(!!opts.sound);
for (const key of ['rivals', 'wind', 'tide', 'laps', 'level']) {
  const group = $('o-' + key);
  const paint = () => group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.value === +opts[key])));
  group.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; opts[key] = +b.value; store.set('vouga-opts', JSON.stringify(opts)); paint(); if (mode === 'menu') newRace(true); });
  paint();
}
function start() {
  audio.start(); document.activeElement?.blur(); mode = 'race'; newRace(); camMode = 0; orbit.yaw = orbit.pitch = 0; orbit.zoom = 1; camPsi = race.player.psi; show(null); meter.begin(); keepAwake();
  say('Aproxima-te da linha e cruza-a para norte depois do sinal', 7);
}
$('go').addEventListener('click', start);
$('again').addEventListener('click', start);
$('restart').addEventListener('click', start);
$('resume').addEventListener('click', () => setPause(false));
for (const id of ['quit', 'tomenu']) $(id).addEventListener('click', () => { mode = 'menu'; audio.pause(false); newRace(true); show('menu'); });

// ---------- mensagens ----------
function say(text, secs = 3.5) { $('msg').textContent = text; banner = secs; $('msg').classList.add('on'); }
function log(text) {
  const li = document.createElement('div'); li.textContent = text; $('log').prepend(li);
  while ($('log').children.length > 3) $('log').lastChild.remove();
  setTimeout(() => li.remove(), 7000);
}
const fmt = s => { const a = Math.abs(s); return `${Math.floor(a / 60)}:${String(Math.floor(a % 60)).padStart(2, '0')}`; };
const WHY = { bombordo: 'amuras a bombordo cede a estibordo', barlavento: 'no mesmo bordo, cede quem está a barlavento', baliza: 'tocaste na baliza' };
const who = b => (b.player ? `${b.name} (tu)` : b.name);
function handle(e) {
  if (e.type === 'gun') { audio.horn(1.3); if (!race.player.ocs) say('Largada!'); }
  if (e.type === 'ocs' && e.boat.player) { audio.horn(0.35, 2); say('Largaste antes do sinal: volta para baixo da linha', 7); }
  if (e.type === 'cleared' && e.boat.player) say('Limpo. Agora cruza a linha');
  if (e.type === 'start' && e.boat.player) say(`Na regata! Cruzaste a linha a ${e.time.toFixed(1)} s do sinal. Baliza laranja a barlavento.`, 6);
  if (e.type === 'mark') { if (e.boat.player) { audio.horn(0.18); say(e.mark === 'W' ? (race.course[e.boat.leg] === 'F' ? 'Baliza montada! À popa até à meta. Iça o patilhão (P)' : 'Baliza montada! À popa até à amarela. Iça o patilhão (P)') : 'Baliza montada! De novo à bolina. Baixa o patilhão (P)', 5); } else log(`${e.boat.name} montou a baliza`); }
  if (e.type === 'penalty' && e.boat.player) { audio.horn(0.25); say('Penalização: ' + WHY[e.why], 5); }
  if (e.type === 'finish') { if (e.boat.player) { audio.horn(1); say(`Cortaste a meta em ${e.place}.º lugar!`, 5); resultTimer = 3.5; const k = `vouga-best-${opts.laps}-${opts.wind}`; const best = +store.get(k); if (!best || e.time < best) store.set(k, e.time.toFixed(1)); } else log(`${e.boat.name} cortou a meta (${e.place}.º)`); }
}
function results() {
  const k = `vouga-best-${opts.laps}-${opts.wind}`, order = race.standings();
  $('table').replaceChildren(...order.map((b, i) => { const tr = document.createElement('tr'); if (b.player) tr.className = 'me'; for (const t of [i + 1 + '.º', who(b), b.finish !== null ? fmt(b.finish) : 'em prova']) { const td = document.createElement('td'); td.textContent = t; tr.append(td); } return tr; }));
  $('best').textContent = store.get(k) ? `O teu melhor tempo com este vento e percurso: ${fmt(+store.get(k))}` : '';
  $('test').hidden = !opts.meter;
  $('test').textContent = `Fluidez: média ${meter.mean.toFixed(0)}, mínimo ${meter.low.toFixed(0)} imagens/s · ${LEVELS[level].name} · ${canvasSize()} · ${GPU}`;
  mode = 'results'; show('results');
}

// ---------- HUD ----------
const map = $('map').getContext('2d');
function drawMap() {
  const c = map.canvas, w = c.width, h = c.height, x0 = SHORE_W - 12, x1 = SHORE_E + 12, z0 = -265, z1 = 75;
  const s = Math.min(w / (x1 - x0), h / (z1 - z0)), X = x => (x - x0) * s + (w - (x1 - x0) * s) / 2, Y = z => (z - z0) * s + (h - (z1 - z0) * s) / 2;
  map.clearRect(0, 0, w, h);
  map.fillStyle = 'rgba(2,12,34,.30)'; map.fillRect(0, 0, w, h);
  map.fillStyle = 'rgba(102,190,123,.34)'; map.fillRect(0, 0, X(SHORE_W), h); map.fillRect(X(SHORE_E), 0, w - X(SHORE_E), h);
  for (const [bx, bz, r] of BANKS) { map.fillStyle = 'rgba(214,190,120,.4)'; map.beginPath(); map.arc(X(bx), Y(bz), r * s * 0.62, 0, 7); map.fill(); }
  for (const p of race.wind.puffs) { map.fillStyle = p.k > 0 ? 'rgba(0,8,20,.34)' : 'rgba(180,220,235,.13)'; map.beginPath(); map.arc(X(p.x), Y(p.z), p.r * s * 0.85, 0, 7); map.fill(); }
  map.strokeStyle = '#fff'; map.setLineDash([5, 4]); map.lineWidth = 2; map.beginPath(); map.moveTo(X(LINE.a.x), Y(0)); map.lineTo(X(LINE.b.x), Y(0)); map.stroke(); map.setLineDash([]);
  const dot = (m, col, r) => { map.fillStyle = col; map.beginPath(); map.arc(X(m.x), Y(m.z), r, 0, 7); map.fill(); };
  dot(MARK_W, '#ff6a13', 7); if (opts.laps > 1) dot(MARK_L, '#f5c400', 6); dot(LINE.a, '#fff', 4); dot(LINE.b, '#ff6a13', 4);
  for (const b of [...race.boats].reverse()) {
    map.save(); map.translate(X(b.x), Y(b.z)); map.rotate(b.psi);
    map.fillStyle = b.player ? '#66be7b' : '#' + b.color.toString(16).padStart(6, '0'); map.strokeStyle = b.player ? '#000' : '#fff'; map.lineWidth = 1.2;
    const k = b.player ? 1.5 : 1; map.beginPath(); map.moveTo(0, -8 * k); map.lineTo(4 * k, 5 * k); map.lineTo(-4 * k, 5 * k); map.closePath(); map.fill(); map.stroke(); map.restore();
  }
  const arrow = (x, y, ang, len, col) => { map.save(); map.translate(x, y); map.rotate(ang); map.strokeStyle = map.fillStyle = col; map.lineWidth = 3; map.beginPath(); map.moveTo(0, -len / 2); map.lineTo(0, len / 2 - 6); map.stroke(); map.beginPath(); map.moveTo(0, len / 2); map.lineTo(-6, len / 2 - 9); map.lineTo(6, len / 2 - 9); map.fill(); map.restore(); };
  const f = Math.max(15, 10.5 * w / (c.clientWidth || w));             // nunca menos de 10,5 px no ecrã
  map.font = `500 ${f}px "Oswald", sans-serif`; map.fillStyle = '#fff';
  arrow(30, 34, race.wind.dir, 34, '#fff'); map.textAlign = 'left'; map.fillText('vento', 10, 54 + f); map.textAlign = 'right';
  if (race.current) { arrow(w - 30, 34, race.current > 0 ? Math.PI : 0, 30, '#8cc4ee'); map.fillStyle = '#8cc4ee'; map.fillText(race.current > 0 ? 'vazante' : 'enchente', w - 10, 54 + f); }
}
const dial = $('dial').getContext('2d');
function drawDial(b) {
  const k = dial.canvas.width / 220, w = 220, r = w / 2 - 4;
  dial.setTransform(k, 0, 0, k, 0, 0); dial.clearRect(0, 0, w, w); dial.save(); dial.translate(w / 2, w / 2);
  dial.fillStyle = 'rgba(2,12,34,.22)'; dial.beginPath(); dial.arc(0, 0, r, 0, 7); dial.fill(); dial.strokeStyle = 'rgba(255,255,255,.55)'; dial.lineWidth = 1.5; dial.stroke(); dial.shadowColor = 'rgba(2,12,34,.9)'; dial.shadowBlur = 5 * k;
  const arc = (a0, a1, col, lw = 9) => { dial.strokeStyle = col; dial.lineWidth = lw; dial.beginPath(); dial.arc(0, 0, r - 6, a0 - Math.PI / 2, a1 - Math.PI / 2); dial.stroke(); };
  arc(b.twa - 30 * D, b.twa + 30 * D, '#c2410c'); arc(b.twa + 39 * D, b.twa + 50 * D, '#66be7b'); arc(b.twa - 50 * D, b.twa - 39 * D, '#66be7b');
  const needle = (a, col, len, wd) => { dial.save(); dial.rotate(a); dial.fillStyle = col; dial.beginPath(); dial.moveTo(0, -r + 2); dial.lineTo(wd, -r + len); dial.lineTo(-wd, -r + len); dial.fill(); dial.restore(); };
  needle(b.twa, '#fff', 30, 9); needle(b.awa, '#8cc4ee', 20, 6);
  // próxima baliza
  const t = race.course[b.leg] === 'W' ? MARK_W : race.course[b.leg] === 'L' ? MARK_L : { x: 0, z: 0 };
  if (b.finish === null) needle(Math.atan2(t.x - b.x, -(t.z - b.z)) - b.psi, '#ff8a3d', 24, 7);
  dial.fillStyle = '#fff'; dial.textAlign = 'center';
  dial.font = '600 50px "Oswald", sans-serif'; dial.fillText((b.speed / KN).toFixed(1), 0, 6);
  dial.font = '500 17px "Oswald", sans-serif'; dial.fillStyle = '#8fe0a3'; dial.fillText('nós', 0, 28);
  dial.fillStyle = '#fff'; dial.font = '500 21px "Oswald", sans-serif'; dial.fillText(`${Math.abs(b.twa / D).toFixed(0)}° ao vento`, 0, 56);
  dial.restore();
}
let hudT = 0, dialT = 0, zoneT = 0;
function hud(dt) {
  const b = race.player;
  drawWheel(b); dialT -= dt; if (dialT <= 0) { dialT = level > 1 ? 0 : 0.08; drawDial(b); }
  hudT -= dt; if (hudT > 0) return; hudT = 0.15; if (++zoneT % 8 === 1) zone();
  drawMap();
  $('clock').textContent = race.t < 0 ? '-' + fmt(-race.t + 0.999) : fmt(b.finish ?? race.t);
  $('clock').classList.toggle('pre', race.t < 0);
  const order = race.standings();
  $('pos').textContent = `${order.indexOf(b) + 1}.º de ${order.length}`;
  const legName = race.course[b.leg] === 'W' ? 'baliza laranja' : race.course[b.leg] === 'L' ? 'baliza amarela' : 'meta';
  const t = race.course[b.leg] === 'W' ? MARK_W : race.course[b.leg] === 'L' ? MARK_L : { x: 0, z: 0 };
  $('leg').textContent = b.finish !== null ? 'Terminado' : !b.started ? 'Largada' : `${legName} a ${Math.hypot(t.x - b.x, t.z - b.z).toFixed(0)} m`;
  $('board-list').replaceChildren(...order.map((o, i) => { const li = document.createElement('li'); if (o.player) li.className = 'me'; const sw = document.createElement('i'); sw.style.background = o.player ? '#66be7b' : '#' + o.color.toString(16).padStart(6, '0'); li.append(sw, `${i + 1}. ${who(o)}`); return li; }));
  const w = race.wind.at(b.x, b.z);
  $('s-wind').textContent = `${(w.kn * (1 - b.dirty)).toFixed(0)} nós`;
  $('s-heel').textContent = `${(b.heel / D).toFixed(0)}°`;
  $('s-trim').style.width = `${Math.round((b.trim ?? 1) * 100)}%`;
  $('s-trimlab').textContent = b.autoTrim ? 'Velas (auto)' : 'Velas (manual)';
  $('s-board').textContent = b.boardDown ? 'em baixo' : 'içado';
  $('s-depth').textContent = `${depth(b.x, b.z).toFixed(1)} m`;
  $('b-lock').setAttribute('aria-pressed', String(!!b.pilot?.lock));
  let warn = '';
  if (b.capsize > 0) warn = 'Virámos! A tripulação está a endireitar o barco';
  else if (b.grounded) warn = b.boardDown ? 'Encalhado na coroa: iça o patilhão (P)' : 'Encalhado: afasta-te da margem';
  else if (depth(b.x, b.z) < 1.5 && b.boardDown) warn = 'Pouco fundo! Cuidado com o patilhão';
  else if (b.heel > 33 * D) warn = b.autoTrim ? 'Muito adornado: arriba ou orça para aliviar (T para folgar à mão)' : 'Muito adornado! Folga a vela (S)';
  else if (Math.abs(b.twa) < 32 * D && b.speed < 1.2 && race.t > 0) warn = 'Proa ao vento: arriba até ao verde do mostrador';
  else if (!b.boardDown && Math.abs(b.twa) < 90 * D) warn = 'À bolina sem patilhão o barco abate: baixa-o (P)';
  else if (b.dirty > 0.1) warn = 'Vento sujo: estás na sombra de outro barco';
  $('warn').textContent = warn; $('warn').hidden = !warn;
}

// ---------- câmara ----------
function updateCamera(dt) {
  const b = race.player, v = views[0];
  camPsi += wrap(b.psi - camPsi) * Math.min(1, dt * 2.2);
  const boat = new THREE.Vector3(b.x, waveH(b.x, b.z, time), b.z);
  const want = new THREE.Vector3(), aim = new THREE.Vector3();
  let snap = 3.5, fov = 50;
  v.onboard(camMode === 2 && mode !== 'menu');
  const around = (yaw, dist, height) => want.set(boat.x - Math.sin(yaw) * dist, height, boat.z + Math.cos(yaw) * dist);
  const narrow = camera.aspect < 1 ? 1.45 : 1;
  if (mode === 'menu') { const a = time * 0.07 + 2.2; around(b.psi + a, 15 * narrow, 3.6); aim.set(boat.x, 2.9, boat.z); snap = 2; }
  else if (camMode === 0) { const up = narrow > 1, ahead = up ? 1.5 : 4, yaw = camPsi + orbit.yaw + b.tack * (up ? 0.12 : 0.3); around(yaw, 14.5 * orbit.zoom * narrow, 4.6 * orbit.zoom + orbit.pitch * 12); aim.set(boat.x + Math.sin(camPsi) * ahead, innerHeight < 520 ? 1.2 : 2.6, boat.z - Math.cos(camPsi) * ahead); }
  else if (camMode === 1) { // helicóptero: por trás da frota, de cima, com o horizonte à vista
    const down = race.player.started && race.course[b.leg] !== 'W', to = race.wind.base + (down ? Math.PI : 0); heliYaw += wrap(to - heliYaw) * Math.min(1, dt * 0.7);
    const yaw = heliYaw + orbit.yaw + Math.sin(time * 0.13) * 0.05, z = orbit.zoom * narrow; around(yaw, 38 * z, (13.5 + Math.sin(time * 0.21) * 0.5) * z + orbit.pitch * 25);
    aim.set(boat.x + Math.sin(yaw) * 22, 1.2, boat.z - Math.cos(yaw) * 22); fov = 42; snap = 2.4;
  }
  else if (camMode === 2) {
    const q = v.group, side = v.side();
    q.updateMatrixWorld(true);
    want.set(-side * 0.8, 1.95, -2.05); v.tilt.localToWorld(want);
    aim.set(-side * 0.2 - Math.sin(orbit.yaw) * 8, 0.6 - orbit.pitch * 5, -2.05 + Math.cos(orbit.yaw) * 8); v.tilt.localToWorld(aim);
    snap = 30; fov = 72;
  } else if (camMode === 3) { const yaw = b.psi + b.tack * 1.75 + orbit.yaw; around(yaw, 12 * orbit.zoom * narrow, 1.5 + orbit.pitch * 10); aim.set(boat.x, 2.8, boat.z); snap = 2.5; }
  else { around(0 + orbit.yaw, 12, 95 * orbit.zoom * narrow); aim.set(boat.x, 0, boat.z - 4); }
  const k = Math.min(1, dt * snap);
  camPos.lerp(want, k); camAim.lerp(aim, camMode === 2 ? 1 : Math.min(1, dt * 6));
  if (camMode === 2) camPos.copy(want);
  if (camPos.y < 0.7) camPos.y = 0.7;
  camera.position.copy(camPos); camera.lookAt(camAim);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------- ciclo ----------
function input(dt) {
  const b = race.player; if (b.auto) return;
  const dir = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  if (wheel.held) { b.pilot = null; const want = wheel.turn / LOCK; b.rudder += clamp(want - b.rudder, -dt * 4, dt * 4); }
  else if (dir) { b.pilot = null; b.rudder = clamp(b.rudder + dir * dt * 4, -1, 1); if (Math.sign(b.rudder) !== dir) b.rudder = dir * 0.2; }
  else if (!b.pilot) b.rudder *= Math.max(0, 1 - dt * 8);
  const trim = (keys.has('KeyW') || keys.has('ArrowUp') || touch.trim ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') || touch.ease ? 1 : 0);
  if (trim) { b.autoTrim = false; b.sheet = clamp(Math.min(b.sheet, Math.max(b.boom, 0.07)) - trim * dt * 0.7, 3 * D, 88 * D); }
}
function step(dt) {
  input(dt); race.step(dt);
  const ev = race.events.splice(0); if (mode === 'race') ev.forEach(handle);
}
let turn = 0;
function sync(dt) {
  turn++;
  const u = ocean.u;
  ocean.setSea(race.wind.tws);
  u.uWind.value.set(-Math.sin(race.wind.base), Math.cos(race.wind.base));
  race.wind.puffs.forEach((p, i) => u.uPuffs.value[i].set(p.x, p.z, p.r, p.k));
  race.boats.forEach((b, i) => {
    const g = views[i].group, f = fwd(b.psi);
    const h0 = waveH(b.x, b.z, time), h1 = waveH(b.x + f.x * 2.5, b.z + f.z * 2.5, time), h2 = waveH(b.x - f.x * 2.5, b.z - f.z * 2.5, time);
    g.position.set(b.x, h0 * 0.8, b.z);
    g.rotation.set(Math.atan2(h2 - h1, 5) * 0.8, Math.PI - b.psi, 0);
    // aparelho lento: as velas dos barcos mais longe refazem-se em imagens alternadas
    views[i].update(b, time, dt, level < 2 && i > 0 && (turn + i) % (Math.hypot(b.x - race.player.x, b.z - race.player.z) > 45 ? 4 : 2) !== 0);
  });
  for (const k of ['W', 'L', 'pin', 'cr']) { const m = world.marks[k]; m.position.y = waveH(m.position.x, m.position.z, time) * 0.8; }
  ocean.update(race.boats, dt, time);
  updateCamera(dt);
  const b = race.player;
  if (opts.tv && mode === 'race') { camera.updateMatrixWorld(); tv.draw(race, views, camera, camMode, dt); } else tv.clear();
  sun.target.position.set(b.x, 0, b.z); sun.position.copy(sun.target.position).addScaledVector(SUN, 40);
  if (mode !== 'menu') hud(dt);
  if (banner > 0) { banner -= dt; if (banner <= 0) $('msg').classList.remove('on'); }
  audio.update(b.speed / KN, u.uSea.value, ocean.slam);
}
function zone() { tv.avoid($('hud').hidden ? [] : ['top', 'board-panel', 'map', 'tools', 'wheel', 'acts', 'stats'].map(id => { const r = $(id).getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })); }   // etiquetas nunca por baixo dos botões
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); tv.resize(w, h, level ? 2 : 1); zone(); ocean.spray.uH.value = h * pixelRatio * 0.5;
}
addEventListener('resize', resize);

const focus = new THREE.Vector3(); let draws = 0;
function draw() {
  // a textura fina das esteiras segue a zona para onde a câmara olha
  focus.set(race.player.x, 0, race.player.z).lerp(camAim, 0.3);
  ocean.prepass(camera, focus); draws = renderer.info.render.calls;
  if (post && level > 1) post.render(scene, camera); else renderer.render(scene, camera);
}
let last = performance.now(), held = false, acc = 0, lastBeep = 0, drawn = false;
function frame(now) {
  if (window.__stop) return;
  const real = (now - last) / 1000, dt = Math.min(0.25, real); last = now;   // até 4 imagens/s a regata anda em tempo real
  if (mode !== 'pause') {
    time += dt; acc += dt;
    while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; }
    if (mode === 'race' && race.t < 0 && race.t > -5.2) { const s = Math.ceil(-race.t); if (s !== lastBeep && s <= 5) { lastBeep = s; audio.beep(); } }
    if (resultTimer > 0 && mode === 'race') { resultTimer -= dt; if (resultTimer <= 0) results(); }
    if (mode === 'menu' && race.finished >= race.boats.length) newRace(true);
    sync(Math.min(0.1, dt));
  }
  draw();
  if (!drawn) { drawn = true; $('go').disabled = false; $('go').textContent = 'Largar'; }
  const fps = document.visibilityState === 'visible' && mode !== 'pause' ? meter.frame(real) : 0;
  if (fps) { if (!held) gov.sample(fps, mode === 'menu'); if (opts.meter) $('fps').textContent = `${fps.toFixed(0)} imagens/s · ${LEVELS[level].name} · ${canvasSize()}`; }
  requestAnimationFrame(frame);
}

window.claude?.hot?.snapshot?.(() => ({ opts }));
resize(); newRace(true);
camPos.set(race.player.x + 12, 5, race.player.z + 12);
show('menu');
requestAnimationFrame(frame);
window.__game = { start, audio, step, sync, render: draw, scene, renderer, setLevel: l => { gov.limits(l, l, l); }, fix(l, r) { held = true; gov.limits(l, l, l); pixelRatio = r; renderer.setPixelRatio(r); resize(); }, info: () => ({ fps: meter.fps, level, ratio: pixelRatio, size: canvasSize(), calls: draws, tris: renderer.info.render.triangles }),
  shotFrom(c, a, f, k = 0) { const g = views[k].group; g.updateMatrixWorld(true); camera.position.copy(g.localToWorld(new THREE.Vector3(...c))); camera.up.set(0, 1, 0); camera.lookAt(g.localToWorld(new THREE.Vector3(...a))); camera.fov = f; camera.updateProjectionMatrix(); }, get race() { return race; }, setCam: i => { camMode = i; }, tick(n, d = 1 / 30) { for (let i = 0; i < n; i++) { time += d; step(d); sync(d); } } };
