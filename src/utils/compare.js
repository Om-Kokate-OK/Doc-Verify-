import { validateDateOfBirth, validateName, detectSingleSpellingMistake, compareNamesByComponents } from './validation.js'

function normalizeWhitespace(text) {
  return (text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDob(value) {
  if (!value) return null;
  const normalized = value.toString().trim();
  const parsed = validateDateOfBirth(normalized);
  return parsed.isValid ? parsed.convertedDate : normalized;
}

function normalizeAddress(value) {
  if (!value) return '';
  return normalizeWhitespace(value)
    .replace(/[.,/\-]/g, ' ')
    .replace(/\broad\b/g, 'rd')
    .replace(/\bstreet\b/g, 'st')
    .replace(/\bavenue\b/g, 'ave')
    .replace(/\bhouse\b/g, 'hse')
    .replace(/\bno\b/g, 'num')
    .replace(/\bnear\b/g, 'nr')
    .replace(/\bpost\s*office\b/g, 'po')
    .replace(/\bdist\b/g, 'district')
    .replace(/\bmaharashtra\b/g, 'mh')
    .replace(/\bchikhli\b/g, 'chikhali')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCity(value) {
  if (!value) return '';
  return normalizeWhitespace(value)
    .replace(/[.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSimilarity(a, b) {
  const tokensA = new Set(normalizeWhitespace(a).split(' ').filter(Boolean));
  const tokensB = new Set(normalizeWhitespace(b).split(' ').filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersect = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersect++;
  }
  const union = tokensA.size + tokensB.size - intersect;
  return union === 0 ? 0 : intersect / union;
}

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

export function compareField(values, fieldType = 'general') {
  // values: array of { docName, value } — all non-null/empty
  const filled = values.filter(v => v.value && v.value.trim());
  if (filled.length === 0) return { status: MATCH_STATUS.MISSING, score: 0, notes: 'Not found in any document', validationWarnings: [] };
  if (filled.length === 1) return { status: MATCH_STATUS.MISSING, score: null, notes: 'Only present in one document', validationWarnings: [] };

  let minScore = 1;
  const pairs = [];
  const validationWarnings = [];

  // Apply field-specific validation
  if (fieldType === 'name') {
    for (const val of filled) {
      const nameValidation = validateName(val.value);
      if (!nameValidation.isValid) {
        validationWarnings.push({
          doc: val.docName,
          warnings: nameValidation.warnings
        });
      }
    }
  }

  if (fieldType === 'dob') {
    for (const val of filled) {
      const dobValidation = validateDateOfBirth(val.value);
      if (!dobValidation.isValid) {
        validationWarnings.push({
          doc: val.docName,
          error: dobValidation.error
        });
      }
    }
  }

  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      let aVal = filled[i].value;
      let bVal = filled[j].value;
      let s = similarity(aVal, bVal);
      let phonMatch = soundex(aVal) === soundex(bVal);
      let tokenScore = 0;

      if (fieldType === 'dob') {
        const aNorm = normalizeDob(aVal);
        const bNorm = normalizeDob(bVal);
        if (aNorm && bNorm && aNorm === bNorm) {
          s = 1;
        } else {
          s = 0;
        }
      }

      if (fieldType === 'address') {
        const aNorm = normalizeAddress(aVal);
        const bNorm = normalizeAddress(bVal);
        s = similarity(aNorm, bNorm);
        tokenScore = tokenSimilarity(aNorm, bNorm);
      }

      if (fieldType === 'city') {
        const aNorm = normalizeCity(aVal);
        const bNorm = normalizeCity(bVal);
        s = similarity(aNorm, bNorm);
      }

      // Check for single spelling mistake
      const spellingCheck = detectSingleSpellingMistake(filled[i].value, filled[j].value);

      pairs.push({
        a: filled[i],
        b: filled[j],
        similarity: s,
        phoneticMatch: phonMatch,
        tokenSimilarity: tokenScore,
        singleSpellingMistake: spellingCheck.hasSingleMistake,
        mistakeDetails: spellingCheck.mistakeDetails
      });
      minScore = Math.min(minScore, s);
    }
  }

  let status;
  let flaggedPairs = pairs.filter(p => p.similarity < 0.95);

  if (fieldType === 'dob') {
    status = minScore >= 1 ? MATCH_STATUS.MATCH : MATCH_STATUS.MISMATCH;
  } else if (fieldType === 'address') {
    const bestToken = Math.max(0, ...pairs.map(p => p.tokenSimilarity || 0));
    if (minScore >= 0.8 || bestToken >= 0.6) {
      status = MATCH_STATUS.MATCH;
    } else if (minScore >= 0.5 || bestToken >= 0.4) {
      status = MATCH_STATUS.FUZZY;
    } else {
      status = MATCH_STATUS.MISMATCH;
    }
  } else {
    if (minScore >= 0.95) {
      status = MATCH_STATUS.MATCH;
    } else if (minScore >= 0.65) {
      status = MATCH_STATUS.FUZZY;
    } else {
      status = MATCH_STATUS.MISMATCH;
    }
  }

  // Build notes with spelling mistake detection
  const notes = flaggedPairs.map(p => {
    let note = `"${p.a.value}" (${p.a.docName}) vs "${p.b.value}" (${p.b.docName}) — ${Math.round(p.similarity * 100)}% similar`;
    if (fieldType === 'address' && p.tokenSimilarity) note += `, ${Math.round(p.tokenSimilarity * 100)}% token overlap`;
    if (p.phoneticMatch) note += ', sounds alike (possible spelling error)';
    if (p.singleSpellingMistake) note += ` [${p.mistakeDetails}]`;
    return note;
  });

  return {
    status,
    score: minScore,
    notes: notes.join(' | '),
    pairs,
    validationWarnings: validationWarnings.length > 0 ? validationWarnings : null
  };
}

export function compareAllDocuments(documents) {
  // documents: [{ name: 'Aadhaar Card', fields: { name, dob, address, city }, docType: 'aadhaar'|'pan'|'voter'|'license'|'marksheet' }]
  const fields = ['name', 'dob', 'address', 'city'];
  const results = {};

  for (const field of fields) {
    // Skip certain fields for certain document types
    let values = documents
      .map(doc => ({
        docName: doc.name,
        value: doc.fields?.[field] || '',
        docType: doc.docType
      }))
      .filter(v => {
        // Address: only from Aadhaar, Voter ID, and Driving License
        if (field === 'address' && (v.docType === 'marksheet' || v.docType === 'pan')) {
          return false;
        }
        // DOB: NOT from Marksheet
        if (field === 'dob' && v.docType === 'marksheet') {
          return false;
        }
        // Must have a value
        return v.value && v.value.trim();
      });

    if (field === 'name' && values.length >= 2) {
      // Use special name comparison for name field
      results[field] = compareNamesField(values);
    } else {
      if (field === 'city' && values.length < 2) {
        results[field] = {
          status: MATCH_STATUS.MISSING,
          score: null,
          notes: 'City not found',
          pairs: [],
          validationWarnings: null
        };
      } else {
        results[field] = compareField(values, field);
      }
    }

    results[field].values = documents.map(doc => {
      // For address: return null if from marksheet/pan
      if (field === 'address' && (doc.docType === 'marksheet' || doc.docType === 'pan')) {
        return {
          docName: doc.name,
          value: null,
          excluded: true,
          reason: `${field} not extracted from ${doc.docType}`
        };
      }
      // For DOB: return null if from marksheet
      if (field === 'dob' && doc.docType === 'marksheet') {
        return {
          docName: doc.name,
          value: null,
          excluded: true,
          reason: 'DOB not extracted from Marksheet'
        };
      }
      if (field === 'city' && !doc.fields?.[field]) {
        return {
          docName: doc.name,
          value: null,
          excluded: true,
          reason: 'City not found'
        };
      }
      return {
        docName: doc.name,
        value: doc.fields?.[field] || null
      };
    });
  }

  // Overall verdict
  const statuses = Object.values(results)
    .map(r => r.status)
    .filter(status => status !== MATCH_STATUS.MISSING);
  let overall = 'verified';
  if (statuses.includes(MATCH_STATUS.MISMATCH)) overall = 'critical';
  else if (statuses.includes(MATCH_STATUS.FUZZY)) overall = 'warning';

  return { fields: results, overall };
}

/**
 * Specialized comparison for names with format variation handling
 */
function compareNamesField(values) {
  const filled = values.filter(v => v.value && v.value.trim());
  if (filled.length === 0) return { status: MATCH_STATUS.MISSING, score: 0, notes: 'Not found in any document', validationWarnings: [] };
  if (filled.length === 1) return { status: MATCH_STATUS.MISSING, score: null, notes: 'Only present in one document', validationWarnings: [] };

  let minScore = 1;
  const pairs = [];
  const validationWarnings = [];

  // Validate names
  for (const val of filled) {
    const nameValidation = validateName(val.value);
    if (!nameValidation.isValid) {
      validationWarnings.push({
        doc: val.docName,
        warnings: nameValidation.warnings
      });
    }
  }

  // Compare all pairs using component-based comparison
  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      const componentComparison = compareNamesByComponents(filled[i].value, filled[j].value);

      pairs.push({
        a: filled[i],
        b: filled[j],
        similarity: componentComparison.confidence,
        phoneticMatch: componentComparison.match,
        details: componentComparison.reason,
        componentMatch: true
      });

      minScore = Math.min(minScore, componentComparison.confidence);
    }
  }

  let status;
  if (minScore >= 0.9) {
    // 0.9 or higher = valid match (exact, reordered, or component match)
    status = MATCH_STATUS.MATCH;
  } else if (minScore >= 0.65) {
    status = MATCH_STATUS.FUZZY;
  } else {
    status = MATCH_STATUS.MISMATCH;
  }

  // Build notes
  const notes = pairs
    .filter(p => p.similarity < 0.95)
    .map(p => {
      let note = `"${p.a.value}" (${p.a.docName}) vs "${p.b.value}" (${p.b.docName})`;
      if (p.similarity >= 0.9) {
        note += ` [${p.details}]`;
      } else {
        note += ` — ${Math.round(p.similarity * 100)}% similar [${p.details}]`;
      }
      return note;
    });

  return {
    status,
    score: minScore,
    notes: notes.length > 0 ? notes.join(' | ') : 'All names match (considering format variations)',
    pairs,
    validationWarnings: validationWarnings.length > 0 ? validationWarnings : null
  };
}
