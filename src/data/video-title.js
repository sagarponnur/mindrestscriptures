// Format only the card label. Keep emoji, scripture references and numbers like #1.
export function videoTitle(title) {
  return title
    .replace(/\bgive God (?:20|twenty) seconds?\b/gi, "Make Time for God")
    .replace(/\b(?:in |for |just )?(?:20|twenty)[\s-]+sec(?:ond)?s?\b|\b(?:in |for |just )?(?:3|three)[\s-]+min(?:ute)?s?\b/gi, "")
    .replace(/(?<![\p{L}\p{M}\p{N}_])(?:[#＃](?=[\p{M}\p{N}_]*\p{L})[\p{L}\p{M}\p{N}_]+)+/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/(?:\s*[|•·–—-])+$/u, "")
    .trim() || "Watch prayer on YouTube";
}
