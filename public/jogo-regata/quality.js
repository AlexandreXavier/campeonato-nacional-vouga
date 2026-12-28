// Escolha automática da qualidade gráfica, a partir da fluidez medida neste aparelho.
// Lógica pura, sem ecrã nem three.js (testada em testes/qualidade.mjs).
export const LEVELS = [               // cap e floor: píxeis desenhados por cada píxel CSS, no máximo e no mínimo
  { name: 'Mínimo', cap: 1.25, floor: 0.7 },    // mar simplificado, sem sombras
  { name: 'Leve', cap: 1.5, floor: 1 },
  { name: 'Médio', cap: 1.6, floor: 1 },        // mar completo e brilho do sol
  { name: 'Realista', cap: 1.75, floor: 0.9 },  // mais o reflexo dos barcos na água
];
const SLOW = 40, POOR = 30, FAST = 56;

// level: nível inicial; min e max: limites; dpr: densidade do ecrã; apply(level, ratio): aplica a escolha
export function makeGovernor({ level, min = 0, max = 3, ratio, dpr = 1, apply }) {
  const cap = l => Math.min(dpr, LEVELS[l].cap), floor = l => Math.min(LEVELS[l].floor, dpr * 0.8);
  let L = Math.max(min, Math.min(max, level)), k, before = null, trial = null, first = null, locked = 0, good = 0, bad = 0;
  const ceil = [9, 9, 9, 9], shut = [false, false, false, false];       // o que já se tentou subir e não deu
  const top = l => Math.min(cap(l), ceil[l]), set = (l, r) => { L = l; k = Math.max(floor(l), Math.min(cap(l), r)); good = bad = 0; apply(L, k); };
  set(L, ratio ?? cap(L));
  return {
    get level() { return L; }, get ratio() { return k; },
    limits(a, b, l) { min = a; max = b; before = trial = first = null; locked = 0; shut.fill(false); ceil.fill(9); set(Math.max(a, Math.min(b, l ?? L)), cap(Math.max(a, Math.min(b, l ?? L)))); },
    // fps: média de uma janela estável; calm: menu, onde se pode experimentar subir
    sample(fps, calm) {
      const poor = locked || POOR;
      if (trial) {                                                       // acabou de subir: fica só se aguentar
        const t = trial; trial = null;
        if (fps < SLOW + 5) { if (t.level === L) ceil[L] = t.ratio; else shut[L] = true; set(t.level, t.ratio); return; }
      }
      if (before) {                                                      // acabou de descer a resolução: serviu de alguma coisa?
        const b = before; before = null;
        if (fps < b.fps * 1.07 && fps < SLOW) {
          if (L > min && !b.probe) {                                      // o travão não é a resolução: experimenta o nível abaixo
            if (b.fps > 28 && b.fps < 32) before = { ...b, probe: true };
            set(L - 1, cap(L - 1)); return;
          }
          if (b.fps > 28 && b.fps < 32) { locked = 26; set(b.level, b.ratio); return; }     // nada ajuda: aparelho limitado a 30 imagens/s (poupança de bateria)
          // no nível mínimo, uma medição não chega para desistir: desce até ao fim e só depois compara com o ponto de partida
          first ??= b;
          if (k > floor(L) + 0.01) { before = { fps, level: L, ratio: k }; set(L, k * 0.72); return; }
          const f = first; first = null; locked = Math.max(1, Math.max(fps, f.fps) * 0.75);     // volta a ajustar se piorar muito
          if (fps < f.fps * 1.1 && fps > 24) set(f.level, f.ratio);         // muito lento: fica na mais leve, as medições variam demais para confiar
          return;
        }
      }
      first = null;
      if (fps < (locked || SLOW)) {
        good = 0; if (++bad < 2 && fps > poor * 0.8) return;               // uma janela má pode ser um soluço
        if (k > floor(L) + 0.01) { before = { fps, level: L, ratio: k }; set(L, k * Math.max(0.72, Math.min(0.9, Math.sqrt(fps / 50)))); }
        else if (L > min && fps < poor) set(L - 1, cap(L - 1));
        return;
      }
      bad = 0; if (fps < FAST || !calm || locked) { good = 0; return; }
      if (++good < 2) return;
      const was = { level: L, ratio: k };
      if (k < top(L) - 0.02) { set(L, Math.min(top(L), k * 1.2)); trial = was; }
      else if (L < max && !shut[L + 1]) { set(L + 1, cap(L + 1)); trial = was; }
    },
  };
}

// Mede a fluidez por janelas e ignora o soluço que se segue a cada mudança
export function makeMeter() {
  let n = 0, t = 0, skip = 0, all = 0, allT = 0, low = Infinity;
  return {
    fps: 0,
    settle(s = 1.2) { skip = s; n = t = 0; },
    begin() { all = allT = 0; low = Infinity; },
    get mean() { return allT ? all / allT : 0; }, get low() { return low === Infinity ? 0 : low; },
    // devolve o valor quando se completa uma janela; senão 0
    frame(dt) {
      if (dt > 1) { this.settle(0.5); return 0; }                      // página escondida ou a compilar
      if (skip > 0) { skip -= dt; return 0; }
      n++; t += dt; if (t < 1.5 || n < 20) return 0;
      this.fps = n / t; all += n; allT += t; low = Math.min(low, this.fps); n = t = 0; return this.fps;
    },
  };
}
