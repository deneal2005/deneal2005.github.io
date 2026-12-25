/**
 * Widths of Archivo's capitals at its narrowest and heaviest (62% / 900), in
 * thousandths of an em. Enough to size a line of display type so that it fills
 * its container exactly, whatever the name is, without measuring in the browser.
 */
const ADVANCE: Record<string, number> = {
  A: 530, B: 498, C: 513, D: 509, E: 462, F: 402, G: 543, H: 513, I: 263, J: 453, K: 510, L: 432, M: 705,
  N: 518, O: 554, P: 485, Q: 554, R: 509, S: 469, T: 475, U: 503, V: 490, W: 729, X: 500, Y: 481, Z: 475,
  ' ': 110, '-': 240, '.': 222, '’': 204,
};

/** The gap a letter keeps on each side, in em. Taken off so stems, not gaps, meet the margin. */
export const BEARING = 0.034;

/** Width of `text` in em, set in capitals, from the first stem to the last. */
export const widthOf = (text: string) =>
  [...text.toUpperCase()].reduce((sum, c) => sum + (ADVANCE[c] ?? 500), 0) / 1000 - BEARING * 2;
