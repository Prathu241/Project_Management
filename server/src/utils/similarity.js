/** Word 3-gram shingles + Jaccard similarity: a cheap, explainable copy detector. */
const norm = (t = '') => t.toLowerCase().replace(/[`*_#>\-[\]()]/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2);

export function shingles(text, k = 3) {
  const w = norm(text);
  const s = new Set();
  for (let i = 0; i + k <= w.length; i += 1) s.add(w.slice(i, i + k).join(' '));
  return s;
}

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter += 1;
  return inter / (a.size + b.size - inter);
}

export function sharedPhrases(a, b, max = 5) {
  const out = [];
  for (const x of a) if (b.has(x)) { out.push(x); if (out.length >= max) break; }
  return out;
}
