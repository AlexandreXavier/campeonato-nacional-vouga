import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fleet } from '../src/content/site';
import { initial, valid, course, encode, decode, afloat, validCourse, type Setup } from '../src/regata/course';
import { simulate, standings, frame, order, start, lookup } from '../src/regata/race';
import { highlights } from '../src/regata/media';
const s = initial();
test('Validação de ligações, balizas e limites', () => {
  assert.deepEqual(decode(encode(s)), s);
  for (const x of [
    { heats: 500 },
    { wind: -5 },
    { boats: [s.boats[0], s.boats[0]] },
    {
      marks: [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
    },
    { type: 9 },
    { model: 'constructor' },
    { line: NaN },
    { change: ['fake', 1] },
  ])
    assert(!valid({ ...s, ...x } as Setup));
  assert.equal(decode('???'), null);
  assert.equal(afloat([1300, 1300]), false);
  for (let i = 0; i < 5; i++) for (let d = 0; d < 360; d += 10) assert(validCourse(course(i, d), 140));
});
test('Velocidades estimadas simétricas e vento pela proa', () => {
  assert.equal(lookup(12, 0), 0);
  assert.equal(lookup(12, 55), lookup(12, -55));
  assert(lookup(12, 55) > lookup(4, 55));
});
test('Reprodução determinística, classificação, chegadas e treino', () => {
  const r = simulate(s);
  assert.deepEqual(r, simulate(decode(encode(s))!));
  assert.equal(r.heats.length, 3);
  for (const h of r.heats) {
    assert.equal(h.tracks.length, 8);
    assert.equal(order(h, h.end)[0].track.place, 1);
    assert.equal(highlights(h)[0], start);
    for (const b of h.tracks) {
      assert.equal(b.splits.length, 4);
      assert.equal(frame(b, b.finish).remaining, 0);
      assert.equal(frame(b, 0).t, 0);
      for (let i = 1; i < b.path.length; i++) {
        assert(b.path[i - 1].t < b.path[i].t);
        assert(Number.isFinite(b.path[i].kn));
        if (i % 6 === 0) assert(afloat(b.path[i].p));
      }
    }
  }
  const change: [string, number] = [s.boats[0], (r.heats[0].tracks[0].profile + 1) % 5];
  const trained = simulate({ ...s, change, heats: 1 });
  assert.notEqual(trained.heats[0].tracks[0].finish, r.heats[0].tracks[0].finish);
  assert.deepEqual(
    trained.heats[0].tracks.slice(1).map((x) => x.profile),
    r.heats[0].tracks.slice(1).map((x) => x.profile),
  );
});
test('Frota inteira, percursos distintos e descarte', () => {
  for (let type = 0; type < 5; type++) {
    const dir = [310, 352, 120, 265, 215][type],
      heats = type === 1 ? 4 : 1;
    const r = simulate({
      ...s,
      seed: 3256 + type,
      boats: type === 0 ? fleet.map((b) => b.sail) : s.boats,
      heats,
      dir,
      type,
      marks: course(type, dir),
      discard: true,
    });
    const scores = standings(r);
    for (const x of scores)
      assert.equal(x.total, x.scores.reduce((a, b) => a + b, 0) - (heats >= 4 ? Math.max(...x.scores) : 0));
    assert(r.heats.every((h) => h.tracks.every((t) => Number.isFinite(t.finish))));
  }
});

import { Helm } from '../src/regata/Helm';
test('O treino ao leme mantém a vela escolhida, sem alterar a repetição', () => {
  const h = simulate({ ...s, heats: 1 }).heats[0];
  const tr = h.tracks[3];
  const before = frame(tr, start);
  const control = new Helm(s, h, tr);
  assert.deepEqual(control.position, before.p);
  control.rudder = 1;
  let row = control.step(start);
  for (let step = 1; step <= 400; step++) row = control.step(start + step / 4);
  assert.equal(row.track.sail, s.boats[3]);
  assert(row.distance > 0);
  assert.equal(row.trail?.length, 30);
  assert.deepEqual(frame(tr, start), before);
  assert(afloat(row.p));
});
