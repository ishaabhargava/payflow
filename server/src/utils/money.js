// "100.5" -> 10050n. Returns null for anything that isn't a clean amount.
function parseRupeesToPaise(input) {
    const s = String(input).trim();
    // up to 9 integer digits, optional . and 1-2 decimals. Rejects "1e5", "-5", "1.234".
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
    const [rupees, frac = ''] = s.split('.');
    return BigInt(rupees) * 100n + BigInt(frac.padEnd(2, '0'));
  }
  
  // 10050n -> "100.50"
  function formatPaise(paise) {
    const p = BigInt(paise);
    return `${p / 100n}.${(p % 100n).toString().padStart(2, '0')}`;
  }
  
  module.exports = { parseRupeesToPaise, formatPaise };