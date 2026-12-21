import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readView,
  HOME,
  H,
  stateOf,
  hour,
  activeWarnings,
  tideAt,
  type Warning,
  type Feed,
  feeds,
  modelIds,
} from '../src/condicoes/data/model';
import { Field, MS_TO_KN } from '../src/condicoes/data/field';
import { collect, lisbonTime } from '../src/condicoes/data/sources';
const midnight = Date.parse('2026-12-21T00:00:00Z') / 1000;
const read = (s: string) => readView(new URLSearchParams(s), midnight);
test('Agora, posição, modelo, ligação antiga e hora expirada', () => {
  assert.equal(read('').time, null);
  assert.deepEqual(read('').point, HOME);
  assert.equal(read('flow=off').flow, 'off');
  assert.equal(read('model=gfs_seamless').model, 'gfs_seamless');
  assert.equal(read('model=wrong').model, 'icon_eu');
  assert.equal(read('at=2026-12-22T03:30Z').time, midnight + 27.5 * H);
  assert.equal(read('at=2026-12-16T03:00Z').time, midnight - 24 * H);
  assert.equal(read('at=2027-01-03T03:00Z').time, midnight + 72 * H);
  assert.equal(read('at=2027-01-03T03:00Z').missed, Date.parse('2027-01-03T03:00Z') / 1000);
  assert.equal(read('at=' + midnight).time, midnight);
});
test('Lisboa no verão e inverno e mudança de hora', () => {
  for (const stamp of ['2026-07-12 08:15:00', '2026-12-02 23:34:00', '2026-03-29 03:00:00'])
    assert.equal(hour(lisbonTime(stamp)), stamp.slice(11, 16));
  assert.equal(hour(Date.parse('2026-03-29T01:03:00Z') / 1000), '02:03');
});
test('A maré interpolada não ultrapassa os extremos nem preenche lacunas', () => {
  const events = [
    { time: 0, value: 1, high: false },
    { time: 6 * H, value: 3, high: true },
  ];
  assert.equal(tideAt(events, 3 * H)?.value, 2);
  assert.equal(tideAt(events, 3 * H)?.rising, true);
  assert.equal(tideAt(events, -1), null);
  assert.equal(tideAt(events, 8 * H), null);
});
test('Avisos ativos ordenados por gravidade antes dos previstos e sem expirados', () => {
  const warning: Warning = { level: 'yellow', from: 2, to: 8, text: '', type: 'Vento' };
  assert.deepEqual(
    activeWarnings(
      [warning, { ...warning, level: 'red', from: 6 }, { ...warning, level: 'orange' }, { ...warning, to: 4 }],
      5,
    ).map((w) => w.level),
    ['orange', 'yellow', 'red'],
  );
});
test('Atraso e validade dependem da fonte', () => {
  assert.equal(stateOf('stations', 1600), 'late');
  assert.equal(stateOf('stations', 2800), 'expired');
  assert.equal(stateOf('tide', 2800), 'ok');
});
test('Amostra temporal e espacial, orientação, rajadas desconhecidas e máscara', () => {
  const meta = {
    cols: 2,
    rows: 2,
    lonMin: 0,
    latMax: 1,
    dlon: 1,
    dlat: 1,
    start: 0,
    frames: 2,
    stepSeconds: H,
    uvScale: 1,
    extraScale: 0.25,
    masked: true,
  };
  const bytes = Uint8Array.from(Array.from({ length: 8 }, (_, i) => [128, i < 4 ? 129 : 131, 255]).flat());
  const field = new Field(meta, bytes);
  const wind = field.sample(0.5, 0.5, H / 2)!;
  assert.equal(wind.from, 180);
  assert.equal(wind.kn, 2 * MS_TO_KN);
  assert.equal(wind.gustKn, null);
  assert.equal(field.current(0.5, 0.5, 0)?.to, 0);
  assert.equal(field.sample(0.5, 0.5, H + 1), null);
  assert.equal(field.sample(-2, 0.5, 0), null);
  assert.equal(new Field(meta, new Uint8Array(24)).sample(0.5, 0.5, 0), null);
});
if (process.env.LIVE === '1')
  for (const id of feeds)
    test('Recolha regional · ' + id, async () => {
      const data = await collect(id as Feed);
      if ('meta' in data && 'bytes' in data && typeof data.bytes === 'string') {
        const grid = data as import('../src/condicoes/data/model').Grid;
        const { meta, bytes } = grid;
        const field = new Field(meta, Buffer.from(bytes, 'base64'));
        const now = Date.now() / 1000;
        assert.equal(Buffer.from(bytes, 'base64').length, meta.cols * meta.rows * meta.frames * 3);
        assert(field.covers(now));
        if (modelIds.some((m) => m === id)) {
          assert(field.sample(...HOME, now));
          assert(field.sample(-8.73, 40.664, now + H));
          assert(field.sample(...HOME, now + 72 * H));
        } else {
          assert.equal(field.sample(...HOME, now), null);
          assert(field.sample(-8.86, 40.64, now));
        }
      } else if (id !== 'warnings') assert(Object.keys(data).length > 0);
    });
