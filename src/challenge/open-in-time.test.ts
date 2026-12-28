import { describe, expect, it } from 'vitest';

import fixture from '../../python/fixtures/puzzles.json';
import { openWithTrapdoor, squareStep } from '../crypto/timelock';
import { createOpenInTimeGame, drawPuzzles, measureDevice, readPuzzle, runPuzzle, type Device, type Puzzle } from './open-in-time';

/** Puzzles with answers worked out by hand. The Python kit reproduces the same file. */
const byHand = fixture.puzzles as readonly { why: string; puzzle: Puzzle; squaring_time_ms: number; opened: boolean }[];
/** The file is for 2,000,000 squarings per second. On another device, the same times need another number of them. */
const scaled = (puzzle: Puzzle, { rate }: Device): Puzzle => ({ ...puzzle, squarings: Math.round((puzzle.squarings * rate) / fixture.squarings_per_second) });

interface Info { squarings_per_second: number; puzzles: Puzzle[] }
/** A student's program, written again here from the rules of the game. */
const judge = ({ squarings_per_second, puzzles }: Info, split = false): boolean[] =>
  puzzles.map((one) => one.knows_factors || one.squarings / (split ? one.machines : 1) <= (squarings_per_second * one.deadline_ms) / 1000);

describe('Open in time Challenge', () => {
  it('reproduces every puzzle that was worked out by hand, with the real clock', async () => {
    expect(byHand).toHaveLength(6);
    const device = measureDevice();
    for (const { why, puzzle, squaring_time_ms, opened } of byHand) {
      expect((1000 * puzzle.squarings) / fixture.squarings_per_second, why).toBe(squaring_time_ms);
      expect((await runPuzzle(scaled(puzzle, device), device)).answer, why).toBe(opened);
      expect(readPuzzle(puzzle, fixture.squarings_per_second).right, why).toBe(opened);
    }
    for (const { p, q, start, values } of [fixture.tiny_puzzle, fixture.tiny_puzzle_with_long_exponent]) {
      const n = BigInt(p * q);
      let value = BigInt(start);
      values.forEach((expected, place) => {
        value = squareStep(value, n);
        expect(value).toBe(BigInt(expected));
        expect(openWithTrapdoor(BigInt(start), n, place + 1, BigInt((p - 1) * (q - 1)))).toBe(BigInt(expected));
      });
    }
  });

  it('gives the program the measured speed and the puzzles, and nothing about the outcome', async () => {
    const device = { p: 11n, q: 23n, n: 253n, rate: 2_000_000 };
    const puzzles = byHand.map((one) => one.puzzle);
    expect(await createOpenInTimeGame(device, puzzles).oracles.info!(null)).toEqual({ modulus_bits: 8, squarings_per_second: 2_000_000, puzzles });
  });

  it('is won in fresh games by comparing two times, and never by splitting the work', async () => {
    for (let trial = 0; trial < 4; trial += 1) {
      const device = measureDevice();
      expect(device.n.toString(2)).toHaveLength(512);
      const puzzles = drawPuzzles(device.rate);
      const game = createOpenInTimeGame(device, puzzles);
      const info = await game.oracles.info!(null) as unknown as Info;
      expect(await game.finish(game.parseResult(judge(info)))).toMatchObject({ won: true, title: 'All 6 predictions are right' });
      const careless = createOpenInTimeGame(device, puzzles);
      const lost = await careless.finish(careless.parseResult(judge(info, true)));
      expect(lost.won).toBe(false);
      expect(lost.detail).toMatch(/^Your program predicted that it is opened in time\. At the deadline of \d+ ms, the solver of P[1-6] had finished .* More machines did not help/);
    }
  });

  it('draws all 50 lists of answers, and the careless rules fail every time', () => {
    const rate = 1_234_567;
    const lists = new Set<string>();
    for (let draw = 0; draw < 1500; draw += 1) {
      const puzzles = drawPuzzles(rate);
      const readings = puzzles.map((one) => readPuzzle(one, rate));
      const right = readings.map((one) => one.right);
      const opened = right.filter(Boolean).length;
      expect(opened >= 2 && opened <= 4).toBe(true);
      for (const reader of Object.keys(readings[0]!.careless)) expect(readings.map((one) => one.careless[reader]), reader).not.toEqual(right);
      for (const one of puzzles) {
        // Three digits are kept, so a share can be half a percent past the margin.
        const share = (1000 * one.squarings) / rate / one.deadline_ms;
        expect(one.knows_factors || share < 0.2525 || share > 3.96).toBe(true);
      }
      lists.add(right.join());
    }
    // Each list is missing after 1,500 draws with a chance of about 1 in 14 million million.
    expect(lists.size).toBe(50);
  });

  it('says how far each solver came, and reports a change of speed as an error and not as a loss', async () => {
    const device = measureDevice();
    const [first, , third, fourth] = byHand.map((one) => scaled(one.puzzle, device));
    expect((await runPuzzle(first!, device)).why).toMatch(/^The solver of P1 finished [\d,]+ squarings in \d+ ms, before the deadline of 300 ms\. The key was the same as with the shortcut/);
    expect((await runPuzzle(third!, device)).why).toMatch(/^At the deadline of 200 ms, the solver of P3 had finished [\d,]+ of [\d,]+ squarings\. More machines did not help/);
    expect((await runPuzzle(fourth!, device)).why).toMatch(/^The solver of P4 knows the factors\. The shortcut took \d+\.\d ms instead of [\d,]+ squarings/);
    // Suppose that the lab had measured a speed that is 100 times too high.
    await expect(runPuzzle(third!, { ...device, rate: device.rate * 100 })).rejects.toThrow(/very different speed .* run again/);
  });
});
