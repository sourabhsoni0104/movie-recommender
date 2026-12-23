// Works in the browser and in Node. A film is [title, year, language, minutes, votes, rating, plot, [feature, weight, ...]].
(root => {
  function recommend(data, liked, disliked = [], opt = {}) {
    if (!liked.length) return [];
    const taste = new Map();
    const add = (id, by) => { const v = data.films[id][7]; for (let i = 0; i < v.length; i += 2) taste.set(v[i], (taste.get(v[i]) || 0) + v[i + 1] / 1000 * by); };
    liked.forEach(id => add(id, 1 / liked.length));
    disliked.forEach(id => add(id, -.5 / disliked.length));
    const skip = new Set([...liked, ...disliked]), out = [];
    data.films.forEach((f, id) => {
      if (skip.has(id) || f[1] < (opt.from || 0) || (opt.lang === 'other' && f[2] === 'en') || (opt.lang === 'en' && f[2] !== 'en')) return;
      if (opt.fame === 'known' && f[4] < 1000) return;
      if (opt.fame === 'rare' && (f[4] >= 400 || f[4] < 20)) return;
      let s = 0; const v = f[7];
      for (let i = 0; i < v.length; i += 2) s += (taste.get(v[i]) || 0) * v[i + 1] / 1000;
      if (s > 0) out.push({ id, match: s, rank: s * (.1 + f[5] / 10) * (.8 + Math.min(f[4], 3000) / 15000) });
    });
    return out.sort((a, b) => b.rank - a.rank).slice(0, opt.count || 12).map(r => ({ ...r, why: why(data, liked, r.id) }));
  }
  // The strongest things a film shares with the liked ones, in words.
  function why(data, liked, id) {
    const mine = new Map(); const v = data.films[id][7];
    for (let i = 0; i < v.length; i += 2) mine.set(v[i], v[i + 1]);
    const shared = new Map();
    liked.forEach(l => { const w = data.films[l][7]; for (let i = 0; i < w.length; i += 2) if (mine.has(w[i])) shared.set(w[i], (shared.get(w[i]) || 0) + w[i + 1] * mine.get(w[i])); });
    const top = kind => [...shared].filter(([f]) => data.kinds[f] === kind).sort((a, b) => b[1] - a[1]).map(([f]) => data.names[f]);
    return { director: top('d')[0], cast: top('c').slice(0, 2), themes: top('k').slice(0, 3), genres: top('g').slice(0, 2) };
  }
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function search(data, text, count = 8) {
    const q = plain(text); if (!q) return [];
    data.plain ||= data.films.map(f => plain(f[0]));
    return data.plain.map((t, id) => {
      const bare = t.replace(/^(the|a|an) /, '');
      const s = t === q || bare === q ? 4 : t.startsWith(q) || bare.startsWith(q) ? 3 : (' ' + t).includes(' ' + q) ? 2 : t.includes(q) ? 1 : 0;
      return { id, s: s && s + Math.log10(data.films[id][4] + 1) / 5 };
    }).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, count).map(x => x.id);
  }
  root.Reel = { recommend, search };
  if (typeof module !== 'undefined') module.exports = root.Reel;
})(typeof window !== 'undefined' ? window : globalThis);
