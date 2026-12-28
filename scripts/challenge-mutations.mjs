/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/open-in-time.ts';
export const testFile = 'src/challenge';

const frame = 'src/challenge/scenario-game.ts';
const byHand = "reproduces every puzzle that was worked out by hand, with the real clock";

export const mutations = [
  // The win and lose check.
  { name: 'a game with a wrong prediction is won', owner: 'is won only when every prediction is right', file: frame,
    before: 'won: right === cases.length',
    after: 'won: right >= cases.length - 1' },
  { name: 'a wrong prediction counts as right', owner: "is won only when every prediction is right", file: frame,
    before: "prediction === answer,",
    after: "prediction !== answer," },
  // The lab's own outcome.
  { name: "a solver after the deadline is in time", owner: byHand,
    before: "done === squarings && used <= deadline_ms",
    after: "done === squarings && used >= deadline_ms" },
  { name: "only a solver with many machines uses the shortcut", owner: byHand,
    before: "if (knows_factors) {",
    after: "if (knows_factors && machines > 1) {" },
  { name: "machines share one chain of squarings", owner: byHand,
    before: "const alone = (1000 * squarings) / rate;",
    after: "const alone = (1000 * squarings) / rate / machines;" },
];
