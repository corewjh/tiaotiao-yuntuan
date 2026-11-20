export function seededRandom(seed: number, salt = 0) {
  if (!Number.isSafeInteger(seed)) throw new RangeError("Endless seed must be a safe integer");
  // Mulberry32, mixing in the high bits of seeds larger than 32 bits.
  let state = (seed ^ Math.trunc(seed / 2 ** 32) ^ salt) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}
