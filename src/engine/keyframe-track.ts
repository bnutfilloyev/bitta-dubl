/**
 * Smooth curve through keyframes: a shape-preserving cubic (PCHIP). It moves like a real dolly and
 * never overshoots a key. The first column of a row is the position, the rest are its values.
 */
export class KeyframeTrack {
  private readonly slopes: number[][];

  constructor(readonly rows: readonly number[][]) {
    this.slopes = rows.map((row, i) => row.map((_, column) => this.slopeAt(i, column)));
  }

  /** Writes the values at a position into the matching columns of `out`. Column 0 is left alone. */
  sample(position: number, out: number[]) {
    const { rows, slopes } = this;
    const i = this.segmentAt(position);
    const from = rows[i];
    const to = rows[i + 1];
    const width = to[0] - from[0];
    const t = Math.min(1, Math.max(0, (position - from[0]) / width));
    const t2 = t * t;
    const t3 = t2 * t;
    for (let column = 1; column < from.length; column++) {
      out[column] =
        (2 * t3 - 3 * t2 + 1) * from[column] +
        (t3 - 2 * t2 + t) * width * slopes[i][column] +
        (-2 * t3 + 3 * t2) * to[column] +
        (t3 - t2) * width * slopes[i + 1][column];
    }
    return out;
  }

  private segmentAt(position: number) {
    let low = 0;
    let high = this.rows.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (this.rows[middle][0] <= position) low = middle;
      else high = middle;
    }
    return low;
  }

  private slopeAt(i: number, column: number) {
    const { rows } = this;
    if (column === 0 || i === 0 || i === rows.length - 1) return 0;
    const before = rows[i][0] - rows[i - 1][0];
    const after = rows[i + 1][0] - rows[i][0];
    const slopeBefore = (rows[i][column] - rows[i - 1][column]) / before;
    const slopeAfter = (rows[i + 1][column] - rows[i][column]) / after;
    if (slopeBefore * slopeAfter <= 0) return 0;
    const weightBefore = 2 * after + before;
    const weightAfter = after + 2 * before;
    return (weightBefore + weightAfter) / (weightBefore / slopeBefore + weightAfter / slopeAfter);
  }
}
