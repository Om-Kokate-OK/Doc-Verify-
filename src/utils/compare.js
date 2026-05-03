// Levenshtein distance for fuzzy matching
function levenshtein(a, b) {
  if (!a || !b) return Math.max((a || '').length, (b || '').length);
  a = a.toLowerCase().trim();
  b = b.toLowerCase().trim();
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function similarity(a, b) {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  a = a.toLowerCase().trim();
  b = b.toLowerCase().trim();
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

// Phonetic: simplified Soundex
function soundex(s) {
  if (!s) return '';
  s = s.toLowerCase().replace(/[^a-z]/g, '');
  if (!s) return '';
  const map = { b: '1', f: '1', p: '1', v: '1', c: '2', g: '2', j: '2', k: '2', q: '2', s: '2', x: '2', z: '2', d: '3', t: '3', l: '4', m: '5', n: '5', r: '6' };
  let code = s[0].toUpperCase();
  let prev = map[s[0]] || '0';
  for (let i = 1; i < s.length && code.length < 4; i++) {
    const c = map[s[i]] || '0';
    if (c !== '0' && c !== prev) code += c;
    prev = c;
  }
  return code.padEnd(4, '0');
}

export const MATCH_STATUS = {
  MATCH: 'match',       // exact / near-exact
  FUZZY: 'fuzzy',       // similar but different (spelling variation)
  MISMATCH: 'mismatch', // clearly different
  MISSING: 'missing',   // field not found in one doc
};

export function compareField(values) {
  // values: array of { docName, value } — all non-null/empty
  const filled = values.filter(v => v.value && v.value.trim());
  if (filled.length === 0) return { status: MATCH_STATUS.MISSING, score: 0, notes: 'Not found in any document' };
  if (filled.length === 1) return { status: MATCH_STATUS.MISSING, score: null, notes: 'Only present in one document' };

  let minScore = 1;
  const pairs = [];
  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      const s = similarity(filled[i].value, filled[j].value);
      const phonMatch = soundex(filled[i].value) === soundex(filled[j].value);
      pairs.push({ a: filled[i], b: filled[j], similarity: s, phoneticMatch: phonMatch });
      minScore = Math.min(minScore, s);
    }
  }

  let status;
  let flaggedPairs = pairs.filter(p => p.similarity < 0.95);

  if (minScore >= 0.95) {
    status = MATCH_STATUS.MATCH;
  } else if (minScore >= 0.65) {
    status = MATCH_STATUS.FUZZY;
  } else {
    status = MATCH_STATUS.MISMATCH;
  }

  // Build notes
  const notes = flaggedPairs.map(p =>
    `"${p.a.value}" (${p.a.docName}) vs "${p.b.value}" (${p.b.docName}) — ${Math.round(p.similarity * 100)}% similar${p.phoneticMatch ? ', sounds alike (possible spelling error)' : ''}`
  );

  return { status, score: minScore, notes: notes.join(' | '), pairs };
}

export function compareAllDocuments(documents) {
  // documents: [{ name: 'Aadhaar Card', fields: { name, dob, address, city } }]
  const fields = ['name', 'dob', 'address', 'city'];
  const results = {};

  for (const field of fields) {
    const values = documents.map(doc => ({
      docName: doc.name,
      value: doc.fields?.[field] || '',
    })).filter(v => v.value);

    results[field] = compareField(values);
    results[field].values = documents.map(doc => ({
      docName: doc.name,
      value: doc.fields?.[field] || null,
    }));
  }

  // Overall verdict
  const statuses = Object.values(results).map(r => r.status);
  let overall = 'verified';
  if (statuses.includes(MATCH_STATUS.MISMATCH)) overall = 'critical';
  else if (statuses.includes(MATCH_STATUS.FUZZY)) overall = 'warning';

  return { fields: results, overall };
}
