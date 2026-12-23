// Run: node --test
const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const window = {}; new Function('window', fs.readFileSync(__dirname + '/site/data.js', 'utf8'))(window);
const D = window.DATA, { recommend, search } = require('./site/recommend.js');
const find = (t, y) => { const i = D.films.findIndex(f => f[0] === t && (!y || f[1] === y)); assert.ok(i >= 0, t); return i; };
const names = r => r.map(x => D.films[x.id][0]);
test('sequels and close relatives come up', () => {
  for (const [a, b] of [['Toy Story', 'Toy Story 2'], ['The Godfather', 'The Godfather: Part II'], ['Alien', 'Aliens'], ['Batman Begins', 'The Dark Knight'], ['Before Sunrise', 'Before Sunset'], ['Iron Man', 'Iron Man 2'], ['Kill Bill: Vol. 1', 'Kill Bill: Vol. 2']])
    assert.ok(names(recommend(D, [find(a)], [], { count: 10 })).includes(b), `${a} -> ${b}: ${names(recommend(D, [find(a)]))}`);
});
test('films already chosen never come back', () => {
  const l = [find('Alien'), find('Aliens')], n = [find('Alien³')];
  const r = recommend(D, l, n, { count: 500 }).map(x => x.id);
  for (const id of [...l, ...n]) assert.ok(!r.includes(id));
});
test('a disliked film pushes its relatives down', () => {
  const l = [find('Iron Man')], at = d => recommend(D, l, d, { count: 5000 }).findIndex(x => D.films[x.id][0] === 'Captain America: The First Avenger');
  assert.ok(at([find('Captain America: Civil War')]) > at([]));
});
test('filters hold', () => {
  const l = [find('Inception')];
  assert.ok(recommend(D, l, [], { from: 2010, count: 50 }).every(r => D.films[r.id][1] >= 2010));
  assert.ok(recommend(D, l, [], { lang: 'other', count: 50 }).every(r => D.films[r.id][2] !== 'en'));
  assert.ok(recommend(D, l, [], { fame: 'rare', count: 50 }).every(r => D.films[r.id][4] < 400));
});
test('films that share a title keep their own details', () => {
  const both = D.films.filter(f => f[0] === 'Batman'); assert.deepEqual(both.map(f => f[1]).sort(), [1966, 1989]);
  const dir = f => f[7].filter((_, i) => i % 2 === 0).filter(i => D.kinds[i] === 'd').map(i => D.names[i]);
  assert.ok(dir(both.find(f => f[1] === 1989)).includes('Tim Burton')); assert.ok(!dir(both.find(f => f[1] === 1966)).includes('Tim Burton'));
});
test('search forgives accents, case and a missing "the"', () => {
  assert.equal(D.films[search(D, 'amelie')[0]][0], 'Amélie'); assert.equal(D.films[search(D, 'dark knight')[0]][0], 'The Dark Knight'); assert.deepEqual(search(D, '  '), []);
});
