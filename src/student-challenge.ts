import starter from '../python/starters/open_in_time.py?raw';
import solution from '../python/solutions/open_in_time.py?raw';
import { mountScenarioPanel } from './challenge/panel';
import { createOpenInTimeGame } from './challenge/open-in-time';

export function mountTimeLockPuzzleChallenge(panel: HTMLElement, reveal: () => void): void {
  mountScenarioPanel(panel, {
    lab: 'time-lock-puzzle',
    level: 'Advanced',
    goal: 'Predict from the measured speed of your device which time-lock puzzles are opened before a deadline.',
    intro:
      'A time-lock puzzle turns work into time. The lab first measures how fast this device can square. Then you get six solvers, each with a puzzle, a deadline and perhaps some help. Write the rule that says who is in time, and then let the lab run every solver against a real clock.',
    rules:
      'Every game has 6 new puzzles. At least 2 are opened in time and at least 2 are not. There are 50 possible lists of answers and all are equally likely, so guessing wins about 1 game in 50. You win a game when all 6 predictions are right. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.',
    exercise: {
      id: 'open-in-time',
      label: 'Will it open in time?',
      description:
        'Six messages are locked with time-lock puzzles of different sizes. Each solver works at the speed of this device and must open the message before a deadline. Some solvers own many machines, and some know the two prime factors of N. Your program must decide for each puzzle whether it is opened in time.',
      inputHint:
        'Return a list of 6 answers, in the order of the puzzles: True if the puzzle is opened before its deadline, False if not.',
      apiHint:
        'def predict(scenario) -> list[bool]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "modulus_bits", "squarings_per_second" (measured on this device at the start of the game) and "puzzles". Each puzzle has "name", "squarings", "deadline_ms" (1000 milliseconds are one second), "machines" (how many machines of this speed the solver owns) and "knows_factors" (True when the solver knows the prime factors of N).',
      explanation:
        'The success rate is the percentage of fresh games for which all your predictions were right. It shows that your rule agrees with the clock of this device. It does not prove that nobody can calculate the chain faster. That is an assumption, and a faster machine opens every puzzle sooner.',
      card: {
        construction:
          'The key of a message comes from the last value of a chain. The chain begins with a start value, and every step squares the last result modulo N. The number of steps is "squarings". The message is sealed with AES-256-GCM, so only the right last value opens it. All puzzles of one game use the same N of 512 bits.',
        game: 'A solver starts at 0 ms and must have the message open at "deadline_ms". A solver who knows the factors of N may use the creator’s shortcut from the Security tab. All other solvers calculate the chain.',
        budget: 'Reading the facts is free, and you may do it up to 8 times. You get one list of answers per game.',
        predict:
          'Suppose that a program divides the number of squarings by the number of machines. Before you run anything, decide whether it says "in time" too often, too rarely, or both.',
        notes: [
          'A device is not always equally fast. So squaring alone needs at most a quarter of the deadline, or at least four times the deadline.',
          'If your device pauses, the lab repeats a run up to 3 times. If its speed changed too much, the run stops with an error, and this is not a loss.',
          'An N of 512 bits is too small for real use. It keeps this game short.',
        ],
        links: [
          { href: 'https://hdl.handle.net/1721.1/149822', label: 'Rivest, Shamir, Wagner: time-lock puzzles' },
          { href: 'https://doi.org/10.1007/978-3-030-56877-1_17', label: 'Rotem, Segev: faster squaring and factoring' },
        ],
      },
      starter,
      solution,
      solutionTitle: 'Time is squarings divided by speed.',
      prediction: 'Every fresh game is won: 100% success.',
      solutionExplanation:
        'The program divides the number of squarings by the measured speed and compares the time with the deadline. It does not use the number of machines. Each squaring needs the result of the one before, so a second machine has nothing to do. A solver who knows the factors does not need the chain. The factors make the huge exponent small, and one modular power gives the same last value in a few milliseconds at most. A program that shares the work between the machines is wrong in every game here, because at least one solver has many machines and is still too late.',
      createGame: () => createOpenInTimeGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 6 answers, for example <code>return [True, False, False, True, True, False]</code>.',
    classroom: {
      steps: [
        'Run the starter without changing it. Take the measured speed and work out the solving time of two puzzles on paper.',
        'Write down your six answers for that game before you change the program.',
        'Finish the program and compare your measured success with your prediction.',
        'Change the solution so that it divides by the number of machines. Find a puzzle that it gets wrong and explain what the other machines are waiting for.',
        'Somebody wants to lock a message for one year. Work out the number of squarings from your measured speed, and say what happens if another person has a machine that is ten times faster.',
      ],
      handIn: 'Hand in your program, the exported results and your answers to the last two steps.',
    },
  }, reveal);
}
