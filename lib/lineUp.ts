// The idea behind Afri Speak's pronunciation check, on two made-up curves.
// Dynamic time warping matches each point of one curve to the closest stretch of the other,
// so the same word said slowly still lines up.

export const POINTS = 48; // samples in the native speaker's curve
export const SLOWEST = 0.6;

const bump = (t: number, centre: number, width: number) => Math.exp(-((t - centre) ** 2) / (2 * width * width));
const REST = 0.1;
const word = (t: number) => REST + 0.5 * bump(t, 0.27, 0.085) + 0.8 * bump(t, 0.68, 0.11);
const otherWord = (t: number) =>
  REST + 0.85 * bump(t, 0.17, 0.06) + 0.3 * bump(t, 0.46, 0.05) + 0.6 * bump(t, 0.8, 0.07);

/** A curve of `length` points: the word itself at 0, a different word at 1. */
export function curve(length: number, difference = 0) {
  return Array.from({ length }, (_, i) => {
    const t = i / (length - 1);
    return (1 - difference) * word(t) + difference * otherWord(t);
  });
}

export function learnerLength(speed: number) {
  return Math.round(POINTS / speed);
}

/** Dynamic time warping. Returns the matched pairs and the average gap along them. */
export function lineUp(a: number[], b: number[]) {
  const n = a.length;
  const m = b.length;
  const cost = Array.from({ length: n }, () => new Float64Array(m));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const gap = Math.abs(a[i] - b[j]);
      const before =
        i === 0 && j === 0
          ? 0
          : Math.min(
              i > 0 ? cost[i - 1][j] : Infinity,
              j > 0 ? cost[i][j - 1] : Infinity,
              i > 0 && j > 0 ? cost[i - 1][j - 1] : Infinity,
            );
      cost[i][j] = gap + before;
    }
  }
  const pairs: [number, number][] = [];
  let i = n - 1;
  let j = m - 1;
  while (i > 0 || j > 0) {
    pairs.push([i, j]);
    const up = i > 0 ? cost[i - 1][j] : Infinity;
    const left = j > 0 ? cost[i][j - 1] : Infinity;
    const diagonal = i > 0 && j > 0 ? cost[i - 1][j - 1] : Infinity;
    if (diagonal <= up && diagonal <= left) {
      i--;
      j--;
    } else if (up <= left) {
      i--;
    } else {
      j--;
    }
  }
  pairs.push([0, 0]);
  pairs.reverse();
  return { pairs, gap: cost[n - 1][m - 1] / pairs.length };
}

/** No lining up: point 1 against point 1, point 2 against point 2, and silence where one runs out. */
export function pointByPoint(a: number[], b: number[]) {
  const length = Math.max(a.length, b.length);
  let total = 0;
  for (let i = 0; i < length; i++) total += Math.abs((a[i] ?? REST) - (b[i] ?? REST));
  return total / length;
}

/** An average gap in plain words. */
export function verdict(gap: number) {
  if (gap < 0.03) return "they match";
  if (gap < 0.06) return "they are close";
  return "they are far apart";
}
