/** Always the same random number, 0..1, for the same `n`. */
export function randomOf(n: number) {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}
