# Time-Lock Puzzle Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-time-lock-puzzle/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/open_in_time.py` and read it. It prints the measured speed of your computer and the six puzzles.
2. Run it. It says False for everything, so it wins no games yet.

   ```sh
   python3 run_game.py starters/open_in_time.py
   ```

3. Replace the TODO part, so that your program names exactly the puzzles that are opened in time.

On Windows, type `py` instead of `python3`.

## The exercise

Six messages are locked with time-lock puzzles. Each one has a solver and a deadline. The lab first
measures how many squarings your computer does in one second. Which solvers open their puzzle before the
deadline?

`scenario.info()` returns a dictionary:

| Name | Value |
| --- | --- |
| `modulus_bits` | the size of the modulus N, always 512 |
| `squarings_per_second` | the speed of one machine, measured on your computer at the start of this game |
| `puzzles` | a list of six puzzles |

Each puzzle is a dictionary:

| Name | Value |
| --- | --- |
| `name` | `P1` to `P6` |
| `squarings` | the number of squarings that lead from the start value to the key |
| `deadline_ms` | the time that the solver has, in milliseconds; 1000 milliseconds are one second |
| `machines` | how many machines of this speed the solver owns |
| `knows_factors` | `True` when the solver knows the two prime factors of N, as the creator of the puzzle does |

`predict(scenario)` must return a list of six answers, in the same order as `puzzles`: `True` if the
puzzle is opened before its deadline, `False` if not.

You win a game when all six answers are right. At least two puzzles are opened in time and at least two
are not. Guessing wins about 1 game in 50. You may call `scenario.info()` up to 8 times per game.

A computer is not always equally fast. So squaring alone needs at most a quarter of the deadline, or at
least four times the deadline. When a result does not fit the measured speed, the lab tries up to three
times. If it still does not fit, the run stops with a message, and the stopped game is not a win and not
a loss. Then close other programs and start again.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The solvers start only after your answer is in. Your program may use 4 seconds for each game. An error,
a broken rule or more time than that ends the whole run, and the stopped game is not a win and not a loss.

## One difference from the page

The page seals the messages with AES-256-GCM. Python has no AES of its own, so this kit seals them with
HMAC-SHA-256: one part makes a keystream and another part makes a tag. The message still opens only with
the right end value, so the right answers are the same. The factors of a 512-bit modulus can be found
with known methods, so this size is for learning only.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the puzzles, the clock, the shortcut and the rules of the game.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need
  to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

This is a teaching program and nobody has audited it. Do not use it to protect a real message. Real
systems should use a maintained and reviewed library.
