(function () {
  'use strict';

  const alphabet = '0123456789BCDFGHJKLMNPQRSTVWXY';
  const viewers = Object.freeze([
    Object.freeze({
      id: 'wizulus',
      name: 'Wizulus',
      course: 'https://smm2.wizul.us/smm2/level/',
      maker: 'https://smm2.wizul.us/smm2/maker/',
      courseNote: 'Course viewer',
      makerNote: 'Maker profile',
    }),
    Object.freeze({
      id: 'smm2-viewer',
      name: 'SMM2 Viewer',
      course: 'https://www.smm2-viewer.com/courses/',
      maker: 'https://www.smm2-viewer.com/players/',
      courseNote: 'Course viewer',
      makerNote: 'Maker profile',
    }),
    Object.freeze({
      id: 'cyzon',
      name: 'Cyzon',
      course: 'https://mm2list.cyzon.us/cached-view/',
      maker: 'https://mm2list.cyzon.us/search/by_maker/',
      compact: true,
      courseNote: 'Cached courses only',
      makerNote: 'Uncleared courses by this maker',
    }),
    Object.freeze({
      id: 'thumbnail',
      name: 'Course thumbnail',
      course: 'https://tgrcode.com/mm2/level_entire_thumbnail/',
      compact: true,
      courseNote: 'Full-course image',
    }),
  ]);

  function decodeCode(rawCode) {
    let value = 0n;
    for (const character of [...rawCode].reverse()) {
      value = value * 30n + BigInt(alphabet.indexOf(character));
    }

    return value;
  }

  // https://github.com/kinnay/NintendoClients/wiki/Data-Store-Codes#super-mario-maker-2
  function hasValidChecksum(rawCode) {
    const value = decodeCode(rawCode);
    if (value >> 40n !== 8n || !(value & 0x1000n)) return false;
    // Only the low six bits of the decoded ID enter the checksum.
    const low = ((value >> 14n) ^ 0x1580e07cn) & 63n;
    return ((value >> 34n) & 63n) === ((low - 31n) & 63n);
  }

  // Choose non-overlapping codes in a run of groups. Never discard just part of a
  // hyphenated token: four groups are malformed, six can be two complete IDs.
  function* splitCodes(groups) {
    const best = [];
    best[groups.length] = { count: 0, valid: 0, spaces: 0 };
    let nextWord = groups.length;
    for (let i = groups.length - 1; i >= 0; i--) {
      if (groups[i + 1]?.separator === ' ') nextWord = i + 1;
      if (groups[i].separator === ' ') best[i] = { ...best[nextWord], code: null, next: nextWord };
      const tail = best[i + 3];
      if (!tail || groups[i].separator === '' || groups[i + 3]?.separator === '') continue;

      const code = groups[i].text + groups[i + 1].text + groups[i + 2].text;
      const count = tail.count + 1;
      const valid = tail.valid + Number(hasValidChecksum(code));
      const spaces = tail.spaces + Number(groups[i + 1].separator === ' ') + Number(groups[i + 2].separator === ' ');
      const other = best[i];
      // Prefer more valid checksums, then more IDs, fewer internal spaces, then the earlier spelling.
      if (
        !other ||
        valid > other.valid ||
        (valid === other.valid && (count > other.count || (count === other.count && spaces <= other.spaces)))
      ) {
        best[i] = { count, valid, spaces, code, next: i + 3 };
      }
    }
    for (let i = 0; i < groups.length; i = best[i].next) {
      if (best[i].code) yield best[i].code;
    }
  }

  function* findCodes(text) {
    const token = /(?<![A-Z0-9_])(?:[B-DF-HJ-NP-TV-Y0-9]{3}){1,3}(?![A-Z0-9_])/gi;
    let end = 0;
    let groups = [];
    for (const match of text.matchAll(token)) {
      const gap = text.slice(end, match.index);
      if (!/^[ \t]*(?:-[ \t]*)?$/u.test(gap)) {
        yield* splitCodes(groups);
        groups = [];
      }
      const separator = groups.length && gap.includes('-') ? '-' : ' ';
      for (let i = 0; i < match[0].length; i += 3) {
        groups.push({ text: match[0].slice(i, i + 3).toUpperCase(), separator: i === 0 ? separator : '' });
      }
      end = match.index + match[0].length;
    }
    yield* splitCodes(groups);
  }

  function extractCodes(input) {
    // Separate list items before NFKC turns circled numbers into ordinary digits.
    const text = input
      .replace(/[⓪①-⑳㉑-㉟㊱-㊿]/gu, '\n')
      .normalize('NFKC')
      .replace(/[\u2010-\u2015\u2212\uFE58\uFE63]/g, '-');
    const byCode = new Map();
    let occurrences = 0;

    for (const rawCode of findCodes(text)) {
      occurrences += 1;
      if (byCode.has(rawCode)) {
        byCode.get(rawCode).count += 1;
        continue;
      }

      byCode.set(rawCode, {
        code: `${rawCode.slice(0, 3)}-${rawCode.slice(3, 6)}-${rawCode.slice(6)}`,
        rawCode,
        // Bit 13 distinguishes makers from courses.
        type: (decodeCode(rawCode) >> 13n) & 1n ? 'maker' : 'course',
        count: 1,
      });
    }

    const codes = [...byCode.values()];
    return { codes, occurrences, duplicates: occurrences - codes.length };
  }

  function getLinks(entry, selectedViewers) {
    return viewers
      .filter((viewer) => selectedViewers.includes(viewer.id) && viewer[entry.type])
      .map((viewer) => ({
        viewerId: viewer.id,
        name: viewer.name,
        note: viewer[`${entry.type}Note`],
        url: viewer[entry.type] + (viewer.compact ? entry.rawCode : entry.code),
      }));
  }

  const api = Object.freeze({ viewers, extractCodes, getLinks, hasValidChecksum });
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    window.Smm2Tool = api;
  }
})();
