/**
 * Challenge game: which time-lock puzzles are open before their deadline.
 *
 * At the start of a game the lab measures how fast this device squares. Six solvers then get a
 * puzzle and a deadline each. The student predicts which of them are in time. Then the lab locks
 * the messages, really squares until the end or the deadline, and reads the clock.
 */
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';

import { sealMessage } from '../crypto/aes';
import { bitLength, byteLength, randomBelow as randomBigBelow } from '../crypto/bigint';
import { generateModulus } from '../crypto/primes';
import { openWithTrapdoor, squareStep, tryOpen } from '../crypto/timelock';
import { squareStepBench } from '../ui/bench';
import { createScenarioGame, drawAnswers, pick, yesOrNo, type Outcome } from './scenario-game';

const NAMES = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'] as const;
/** At least this many puzzles are opened in time, and at least this many are not. */
const LEAST = 2;
const PRIME_BITS = 256;
const DEADLINES = [10, 15, 20, 30, 50, 80, 120, 200, 300, 400] as const;
const MACHINES = [1, 1, 10, 100, 1000] as const;
/** Squaring alone takes at most 1/4 of the deadline, or at least 4 times the deadline. */
const MARGIN = 4;
/** The longest expected busy time of one game, in milliseconds. */
const BUDGET = 450;
const TRIES = 3;
/** The solver looks at the clock after this many squarings. */
const BLOCK = 500;

export interface Puzzle {
  readonly name: string;
  readonly squarings: number;
  readonly deadline_ms: number;
  readonly machines: number;
  readonly knows_factors: boolean;
}
export interface Device { readonly p: bigint; readonly q: bigint; readonly n: bigint; readonly rate: number }

export const rules = yesOrNo({
  exercise: 'open-in-time',
  noun: 'puzzle',
  shape: 'True if the solver opens the puzzle before its deadline, False if not.',
  yes: 'that it is opened in time',
  no: 'that it is not opened in time',
});

export interface Reading { readonly right: boolean; readonly careless: Readonly<Record<string, boolean>> }
/** On paper: is it opened in time? Then the same question for two careless readers. */
export function readPuzzle({ squarings, deadline_ms, machines, knows_factors }: Puzzle, rate: number): Reading {
  const alone = (1000 * squarings) / rate;
  return {
    right: knows_factors || alone < deadline_ms,
    careless: {
      splitsTheWork: knows_factors || alone / machines < deadline_ms,
      forgetsTheShortcut: alone < deadline_ms,
    },
  };
}

/* ---------- Drawing a game ---------- */

function drawPuzzle(name: string, opened: boolean, rate: number): Puzzle {
  const knows_factors = opened && Math.random() < 2 / 5;
  // The shortcut takes a few milliseconds on a slow device, so its deadlines start at 30.
  const deadline_ms = pick(knows_factors ? DEADLINES.filter((time) => time >= 30) : DEADLINES);
  const share = opened && !knows_factors
    ? 1 / (MARGIN * 3 ** (Math.random() ** 2)) // from 1/12 to 1/4 of the deadline
    : MARGIN * 100 ** (Math.random() ** 3); // from 4 to 400 times the deadline, more often near 4
  const exact = (share * deadline_ms * rate) / 1000;
  return { name, squarings: Math.max(1, Math.trunc(Number(exact.toPrecision(3)))), deadline_ms, machines: pick(MACHINES), knows_factors };
}

const busy = (one: Puzzle, rate: number) => (one.knows_factors ? 1 : Math.min((1000 * one.squarings) / rate, one.deadline_ms));

/** Draw the answers first, then puzzles that have them and that catch the careless readers. */
export function drawPuzzles(rate: number): Puzzle[] {
  const answers = drawAnswers(NAMES.length, LEAST);
  for (;;) {
    const puzzles = NAMES.map((name, place) => drawPuzzle(name, answers[place]!, rate));
    const inTime = puzzles.filter((_, place) => answers[place]);
    const late = puzzles.filter((_, place) => !answers[place]);
    const squared = inTime.filter((one) => !one.knows_factors).map((one) => one.squarings);
    if (
      // One puzzle is in time only because of the shortcut. One is late although its machines, if
      // they could split the work, would be in time.
      inTime.some((one) => one.knows_factors)
      && late.some((one) => readPuzzle(one, rate).careless.splitsTheWork)
      // Neither the number of squarings alone nor the deadline alone tells the answers apart.
      && squared.length > 0 && Math.max(...squared) > Math.min(...late.map((one) => one.squarings))
      && Math.max(...late.map((one) => one.deadline_ms)) > Math.min(...inTime.map((one) => one.deadline_ms))
      && puzzles.reduce((sum, one) => sum + busy(one, rate), 0) <= BUDGET
    ) return puzzles;
  }
}

/* ---------- Running it ---------- */

/** A new N for this game, and how many squarings per second this device does with it. */
export function measureDevice(): Device {
  const { p, q, n } = generateModulus(PRIME_BITS);
  // A pause makes a measurement too low and never too high, so the better one counts.
  return { p, q, n, rate: Math.round(Math.max(squareStepBench(n), squareStepBench(n))) };
}

/** Square again and again until the end of the chain or the deadline. */
function squareUntil(start: bigint, squarings: number, n: bigint, deadline: number): { value: bigint; done: number; used: number } {
  let value = start;
  let done = 0;
  const begin = performance.now();
  for (;;) {
    const next = Math.min(done + BLOCK, squarings);
    for (; done < next; done += 1) value = squareStep(value, n);
    const used = performance.now() - begin;
    if (done === squarings || used > deadline) return { value, done, used };
  }
}

const inDigits = (count: number) => count.toLocaleString('en-US');

/** Lock a fresh message, let the solver work until the deadline, and say what happened. */
export async function runPuzzle(puzzle: Puzzle, { p, q, n, rate }: Device): Promise<Outcome<boolean>> {
  const { name, squarings, deadline_ms, machines, knows_factors } = puzzle;
  const phi = (p - 1n) * (q - 1n);
  const start = 2n + randomBigBelow(n - 3n);
  const sealed = await sealMessage(`Message of ${name}`, openWithTrapdoor(start, n, squarings, phi), byteLength(n));
  const locked = { n: n.toString(), a: start.toString(), t: squarings, ...sealed } as Parameters<typeof tryOpen>[0];
  for (let tries = 1; tries <= TRIES; tries += 1) {
    let run: { value: bigint; done: number; used: number };
    if (knows_factors) {
      const begin = performance.now();
      const value = openWithTrapdoor(start, n, squarings, phi);
      run = { value, done: squarings, used: performance.now() - begin };
    } else {
      run = squareUntil(start, squarings, n, deadline_ms);
    }
    const { value, done, used } = run;
    const answer = done === squarings && used <= deadline_ms && (await tryOpen(locked, value)).ok;
    // All times leave a margin of 4. A result that does not fit the measured rate means that the
    // device paused or changed its speed in the meantime, and the solver gets another try.
    if (answer !== readPuzzle(puzzle, rate).right) continue;
    let why = `At the deadline of ${deadline_ms} ms, the solver of ${name} had finished ${inDigits(done)} of ${inDigits(squarings)} squarings.`;
    if (knows_factors) why = `The solver of ${name} knows the factors. The shortcut took ${used.toFixed(1)} ms instead of ${inDigits(squarings)} squarings, and its key opened the message.`;
    else if (answer) why = `The solver of ${name} finished ${inDigits(squarings)} squarings in ${used.toFixed(0)} ms, before the deadline of ${deadline_ms} ms. The key was the same as with the shortcut, and it opened the message.`;
    else if (machines > 1) why += ' More machines did not help, because every squaring needs the result before it.';
    return {
      answer,
      why,
      evidence: { squarings_done: knows_factors ? 0 : done, measured_ms: Math.round(used * 10) / 10, predicted_ms: Math.round((1000 * squarings) / rate), tries },
    };
  }
  throw new Error('This device now works at a very different speed than when the lab measured it. Close other programs and run again.');
}

/** The page gets a turn between two puzzles, but never inside a timed run. */
async function runAll(puzzles: readonly Puzzle[], device: Device): Promise<Outcome<boolean>[]> {
  const outcomes: Outcome<boolean>[] = [];
  for (const puzzle of puzzles) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    outcomes.push(await runPuzzle(puzzle, device));
  }
  return outcomes;
}

/** One fresh game for the browser Challenge. */
export function createOpenInTimeGame(device: Device = measureDevice(), puzzles: readonly Puzzle[] = drawPuzzles(device.rate)): StudentGame<boolean[]> {
  return createScenarioGame(rules, {
    info: { modulus_bits: bitLength(device.n), squarings_per_second: device.rate, puzzles: puzzles.map((one) => ({ ...one })) },
    names: puzzles.map((one) => `puzzle ${one.name}`),
    run: () => runAll(puzzles, device),
  });
}
