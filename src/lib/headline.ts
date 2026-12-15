/** Words that should not be left dangling at the end of the first line. */
const CONNECTORS = new Set(["a", "an", "and", "at", "by", "for", "in", "of", "on", "or", "the", "to", "with"]);

/**
 * Splits a headline into the design's two lines (PDF 01: the second line is the red ribbon in the
 * hero and the red line in the brand banner). The API sends one string, so split at a dash or comma
 * if there is one, otherwise at the word break nearest the middle.
 */
export function splitHeadline(text: string): [string, string | null] {
  const clean = text.trim().replace(/\s+/g, " ");
  const mark = /^(.+?)(?:(,) | [—–-] )(.+)$/.exec(clean);
  if (mark) return [mark[1] + (mark[2] ?? ""), mark[3]];

  const words = clean.split(" ");
  if (words.length < 2) return [clean, null];
  let best = 1;
  let bestGap = Infinity;
  for (let i = 1; i < words.length; i++) {
    const gap = Math.abs(words.slice(0, i).join(" ").length - clean.length / 2);
    if (gap < bestGap) [best, bestGap] = [i, gap];
  }
  while (best > 1 && CONNECTORS.has(words[best - 1].toLowerCase())) best--;
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}
