'use strict';

// Shared by the local page (classic script, no module fetch) and Node tests.
const Studio = (() => {
  const fields = ['source', 'medium', 'campaign', 'content', 'term'];
  const limit = 500;
  const secret = /^(?:(?:access|refresh|id|auth)[_-]?token|token|auth|password|passwd|secret|key|api[_-]?key|sig|signature|x-(?:amz|goog)-.*|client_secret)$/i;

  function parseDestination(raw) {
    if (raw.length > 8192) return { error: 'long' };
    if (!/^https?:\/\/[^/?#]/i.test(raw) || /[\\\u0000-\u0020\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(raw))
      return { error: 'invalid' };
    let url;
    try { url = new URL(raw); } catch { return { error: 'invalid' }; }
    if (url.username || url.password || [...url.searchParams.keys()].some(k => secret.test(k)))
      return { error: 'privateUrl' };
    return { url };
  }

  function tag(raw, params, replace) {
    const { url, error } = parseDestination(raw);
    if (error) return { error };
    const changed = new Set();
    const supplied = new Map(params);
    const found = new Set();
    const keep = [];
    // Preserve the bytes in unrelated parameters, including + vs %20.
    for (const pair of url.search.slice(1).split('&')) {
      if (!pair) continue;
      const [[key, value]] = new URLSearchParams('&' + pair);
      const lower = key.toLowerCase();
      if (!supplied.has(lower)) {
        keep.push(pair);
        continue;
      }
      if (found.has(lower) || value !== supplied.get(lower) || key !== lower)
        changed.add(lower);
      found.add(lower);
    }
    if (changed.size && !replace) return { error: 'conflict', changed: [...changed] };
    const hashAt = url.href.indexOf('#');
    const fragment = hashAt < 0 ? '' : url.href.slice(hashAt);
    url.hash = '';
    url.search = '';
    const final = url.href + '?' + [...keep, new URLSearchParams(params).toString()].join('&') + fragment;
    if (final.length > 8192) return { error: 'long' };
    return { final, changed: [...changed] };
  }

  function build(text, values, replace = false) {
    const lines = text.split(/\r\n?|\n/).map((s, i) => ({ input: s.trim(), n: i + 1 })).filter(r => r.input);
    if (lines.length > limit) return { error: 'overflow', rows: [] };
    const params = fields.map(k => ['utm_' + k, (values[k] || '').trim()]);
    if (lines.length && params.slice(0, 3).some(([, v]) => !v)) return { error: 'required', rows: [] };
    if (params.some(([, v]) => v.length > 120)) return { error: 'longTag', rows: [] };
    const tags = params.filter(([, v]) => v);
    const seen = new Map();
    const rows = lines.map(line => {
      const result = tag(line.input, tags, replace);
      if (result.error) return { n: line.n, ...result };
      if (seen.has(result.final)) return { n: line.n, error: 'duplicate', first: seen.get(result.final) };
      seen.set(result.final, line.n);
      return { ...line, ...result };
    });
    return { rows };
  }

  function csv(rows) {
    const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
    const records = [['line', 'destination', 'campaign_url', 'replaced_tags']];
    for (const row of rows) {
      if (!row.final) continue;
      if (!Number.isSafeInteger(row.n) || !/^https?:\/\//i.test(row.input) ||
          !/^https?:\/\//i.test(row.final) || row.changed.some(k => !fields.includes(k.slice(4)) || !k.startsWith('utm_')))
        throw new TypeError('Invalid export row');
      records.push([row.n, row.input, row.final, row.changed.join(' ')]);
    }
    return '\uFEFF' + records.map(record => record.map(quote).join(',')).join('\r\n') + '\r\n';
  }
  return { fields, limit, build, csv };
})();
if (typeof module !== 'undefined') module.exports = Studio;
