/**
 * Validation utilities for document data
 */

// Allowed document types
export const DOCUMENT_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Driving License',
  'Voter ID',
  '10th Marksheet'
];

/**
 * Extract name components and normalize them
 * Returns { components: string[], normalized: string, original: string }
 */
export function extractNameComponents(name) {
  if (!name || typeof name !== 'string') {
    return { components: [], normalized: '', original: '' };
  }

  const original = name.trim();
  // Split by spaces and filter empty strings
  const components = original
    .split(/\s+/)
    .filter(c => c.length > 0)
    .map(c => c.toLowerCase()); // Normalize to lowercase

  return {
    components,
    normalized: components.join(' '),
    original
  };
}

/**
 * Compare two names by their components
 * Handles case variations and word reordering
 * Returns { match: boolean, confidence: number, reason: string }
 */
export function compareNamesByComponents(name1, name2) {
  if (!name1 || !name2) {
    return { match: false, confidence: 0, reason: 'One or both names empty' };
  }

  const n1 = extractNameComponents(name1);
  const n2 = extractNameComponents(name2);

  // If no components, can't match
  if (n1.components.length === 0 || n2.components.length === 0) {
    return { match: false, confidence: 0, reason: 'Invalid name format' };
  }

  // Check if they have the same number of components
  if (n1.components.length !== n2.components.length) {
    return { match: false, confidence: 0, reason: `Different number of name parts: ${n1.components.length} vs ${n2.components.length}` };
  }

  // Sort components and compare (handles reordering)
  const sorted1 = [...n1.components].sort().join(' ');
  const sorted2 = [...n2.components].sort().join(' ');

  if (sorted1 === sorted2) {
    // Perfect match after sorting (handles "Om Sachin Kokate" vs "Kokate Om Sachin")
    if (n1.normalized === n2.normalized) {
      return { match: true, confidence: 1.0, reason: 'Exact match (same order)' };
    } else {
      return { match: true, confidence: 0.95, reason: `Match with reordering: "${name1.trim()}" = "${name2.trim()}"` };
    }
  }

  // Check if all components match individually (case-insensitive)
  const allMatch = n1.components.every(c1 =>
    n2.components.some(c2 => c1.toLowerCase() === c2.toLowerCase())
  );

  if (allMatch && n1.components.length === n2.components.length) {
    return { match: true, confidence: 0.9, reason: 'All name components match' };
  }

  return { match: false, confidence: 0, reason: `Components don't match: ${n1.normalized} vs ${n2.normalized}` };
}

/**
 * Detect if name is in reversed format (Last First Middle)
 * Returns { isReversed: boolean, originalFormat: string, normalizedFormat: string }
 */
export function detectNameFormat(name) {
  if (!name || typeof name !== 'string') {
    return { isReversed: false, originalFormat: null, normalizedFormat: null };
  }

  name = name.trim();
  const parts = name.split(/\s+/).filter(p => p.length > 0);

  if (parts.length < 2) {
    return { isReversed: false, originalFormat: name, normalizedFormat: name };
  }

  // Check if it looks like reversed format (common in Indian documents)
  // Patterns to detect: Single letter at end (like "O"), or family name followed by given names
  // This is heuristic-based, but works for common patterns

  // If we have at least 3 parts, check if first part looks like a family name
  // Family names typically have 4+ chars, given names can be shorter
  if (parts.length >= 2) {
    // Check if pattern looks like "LastName FirstName" or "LastName FirstName MiddleName"
    // We'll mark as potentially reversed if first part is longer than others
    const firstLen = parts[0].length;
    const avgOtherLen = parts.slice(1).reduce((a, b) => a + b.length, 0) / (parts.length - 1);

    // If first part is significantly longer, might be family name
    if (firstLen > avgOtherLen + 2 && parts.length >= 2) {
      // Could be reversed - but we return both for comparison
      return {
        isReversed: true,
        originalFormat: name,
        normalizedFormat: [...parts.slice(1), parts[0]].join(' ')
      };
    }
  }

  return { isReversed: false, originalFormat: name, normalizedFormat: name };
}

/**
 * Compare two names considering potential format variations
 * Returns { match: boolean, confidence: number, details: string }
 */
export function compareNamesWithFormatVariation(name1, name2) {
  // Use the component-based comparison which is more robust
  return compareNamesByComponents(name1, name2);
}
export function validateDateOfBirth(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return { isValid: false, convertedDate: null, error: 'Date not provided' };
  }

  let date = null;
  let isValid = false;
  let error = null;

  let day, month, year;
  const raw = dateStr.trim();
  const normalized = raw.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

  const ddmmyyyyRegex = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/;
  const yyyymmddRegex = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/;
  const ddMonthRegex = /^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/;
  const monthDdRegex = /^([A-Za-z]{3,9})\s+(\d{1,2})\s+(\d{4})$/;

  const monthMap = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12
  };

  if (ddmmyyyyRegex.test(normalized)) {
    const match = normalized.match(ddmmyyyyRegex);
    day = parseInt(match[1], 10);
    month = parseInt(match[2], 10);
    year = parseInt(match[3], 10);
  } else if (yyyymmddRegex.test(normalized)) {
    const match = normalized.match(yyyymmddRegex);
    year = parseInt(match[1], 10);
    month = parseInt(match[2], 10);
    day = parseInt(match[3], 10);
  } else if (ddMonthRegex.test(normalized)) {
    const match = normalized.match(ddMonthRegex);
    day = parseInt(match[1], 10);
    month = monthMap[match[2].toLowerCase()] || null;
    year = parseInt(match[3], 10);
  } else if (monthDdRegex.test(normalized)) {
    const match = normalized.match(monthDdRegex);
    month = monthMap[match[1].toLowerCase()] || null;
    day = parseInt(match[2], 10);
    year = parseInt(match[3], 10);
  } else {
    return { isValid: false, convertedDate: null, error: 'Invalid date format (expected DD/MM/YYYY, YYYY-MM-DD, DD Month YYYY, or Month DD YYYY)' };
  }

  // Validate date values
  if (month < 1 || month > 12) {
    error = `Invalid month: ${month}`;
  } else if (day < 1 || day > 31) {
    error = `Invalid day: ${day}`;
  } else if (year < 1900 || year > new Date().getFullYear()) {
    error = `Invalid year: ${year} (must be between 1900 and current year)`;
  } else {
    // Create date object and check if it's valid
    date = new Date(year, month - 1, day);
    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
      isValid = true;
    } else {
      error = 'Invalid date (e.g., Feb 30)';
    }
  }

  const convertedDate = isValid ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null;

  return { isValid, convertedDate, error: error || (isValid ? null : 'Invalid date') };
}

/**
 * Validate name - check for garbage/random symbols
 * Returns { isValid: boolean, warnings: string[] }
 */
export function validateName(name) {
  const warnings = [];

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return { isValid: false, warnings: ['Name is empty'] };
  }

  name = name.trim();

  // Check for excessive special characters
  const specialCharCount = (name.match(/[!@#$%^&*()_+=\[\]{};':"\\|,.<>\/?]/g) || []).length;
  if (specialCharCount > 1) {
    warnings.push(`Contains ${specialCharCount} special characters (may indicate garbage text)`);
  }

  // Check for excessive numbers
  const numberCount = (name.match(/\d/g) || []).length;
  if (numberCount > 2) {
    warnings.push(`Contains ${numberCount} digits (unusual for a name)`);
  }

  // Check for mixed case patterns that look wrong (e.g., "rAnDoM")
  const upperCount = (name.match(/[A-Z]/g) || []).length;
  const lowerCount = (name.match(/[a-z]/g) || []).length;
  if (upperCount > 0 && lowerCount > 0 && upperCount + lowerCount > 3) {
    const pattern = (name.match(/[A-Z]/g) || []).join('');
    if (pattern.length > 2 && !/^[A-Z]/.test(pattern)) {
      warnings.push('Unusual capitalization pattern detected');
    }
  }

  // Check minimum length
  if (name.length < 3) {
    warnings.push('Name is too short (should be at least 3 characters)');
  }

  // Check maximum length
  if (name.length > 100) {
    warnings.push('Name is too long (should be under 100 characters)');
  }

  // Check if it looks like actual words (has vowels)
  const vowelCount = (name.match(/[aeiouAEIOU]/g) || []).length;
  if (vowelCount === 0 && name.length > 2) {
    warnings.push('No vowels detected (may not be a valid name)');
  }

  const isValid = warnings.length === 0;

  return { isValid, warnings };
}

/**
 * Detect single spelling mistakes between two names
 * Returns { hasSingleMistake: boolean, mistakeDetails: string }
 */
export function detectSingleSpellingMistake(name1, name2) {
  if (!name1 || !name2) return { hasSingleMistake: false, mistakeDetails: null };

  name1 = name1.toLowerCase().trim();
  name2 = name2.toLowerCase().trim();

  if (name1 === name2) return { hasSingleMistake: false, mistakeDetails: null };

  const len1 = name1.length;
  const len2 = name2.length;

  // Only consider if lengths are similar (within 2 characters)
  if (Math.abs(len1 - len2) > 2) {
    return { hasSingleMistake: false, mistakeDetails: null };
  }

  let differences = 0;
  let diffPosition = -1;

  // Check for single character difference
  if (len1 === len2) {
    for (let i = 0; i < len1; i++) {
      if (name1[i] !== name2[i]) {
        differences++;
        diffPosition = i;
      }
    }
    if (differences === 1) {
      return {
        hasSingleMistake: true,
        mistakeDetails: `Single character difference at position ${diffPosition}: '${name1[diffPosition]}' vs '${name2[diffPosition]}'`
      };
    }
  }

  // Check for single character insertion/deletion
  if (len1 === len2 + 1 || len2 === len1 + 1) {
    const longer = len1 > len2 ? name1 : name2;
    const shorter = len1 > len2 ? name2 : name1;

    for (let i = 0; i <= longer.length; i++) {
      const test = longer.slice(0, i) + longer.slice(i + 1);
      if (test === shorter) {
        return {
          hasSingleMistake: true,
          mistakeDetails: `Single character ${len1 > len2 ? 'deletion' : 'insertion'} at position ${i}`
        };
      }
    }
  }

  return { hasSingleMistake: false, mistakeDetails: null };
}

/**
 * Validate address
 */
export function validateAddress(address) {
  const warnings = [];

  if (!address || typeof address !== 'string' || address.trim().length === 0) {
    return { isValid: false, warnings: ['Address is empty'] };
  }

  address = address.trim();

  if (address.length < 5) {
    warnings.push('Address is too short');
  }

  if (address.length > 500) {
    warnings.push('Address is too long');
  }

  return { isValid: warnings.length === 0, warnings };
}

/**
 * Validate City
 */
export function validateCity(city) {
  const warnings = [];

  if (!city || typeof city !== 'string' || city.trim().length === 0) {
    return { isValid: false, warnings: ['City is empty'] };
  }

  city = city.trim();

  if (city.length < 2) {
    warnings.push('City name is too short');
  }

  if (city.length > 100) {
    warnings.push('City name is too long');
  }

  const numberCount = (city.match(/\d/g) || []).length;
  if (numberCount > 1) {
    warnings.push('City contains multiple digits');
  }

  return { isValid: warnings.length === 0, warnings };
}

/**
 * Validate document type
 */
export function validateDocumentType(docType) {
  if (!docType || typeof docType !== 'string') {
    return { isValid: false, error: 'Document type not identified' };
  }

  const normalized = docType.trim();

  // Check exact matches
  if (DOCUMENT_TYPES.includes(normalized)) {
    return { isValid: true, error: null, normalizedType: normalized };
  }

  // Try to find similar matches
  const similar = DOCUMENT_TYPES.find(type =>
    normalized.toLowerCase().includes(type.toLowerCase()) ||
    type.toLowerCase().includes(normalized.toLowerCase())
  );

  if (similar) {
    return { isValid: true, error: null, normalizedType: similar };
  }

  return { isValid: false, error: `Unrecognized document type. Expected one of: ${DOCUMENT_TYPES.join(', ')}` };
}
