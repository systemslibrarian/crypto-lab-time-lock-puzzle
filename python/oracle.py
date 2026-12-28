"""The Time-Lock Puzzle game: six locked messages, six deadlines, and six predictions.

Your job is to predict for each puzzle whether its solver opens it before the deadline.

This file is a separate Python version of the game on the page. The squarings and the shortcut are the
same. The page seals the message with AES-256-GCM. Python has no AES of its own, so this kit seals it
with HMAC-SHA-256 instead. The message still opens only with the right end value of the puzzle.
"""

import hashlib
import hmac
import secrets
from time import perf_counter

from labkit.scenario import Game, Outcome, Round, draw_answers, yes_or_no

EXERCISES = ("open-in-time",)
PUZZLES = ["P1", "P2", "P3", "P4", "P5", "P6"]
LEAST = 2  # at least this many puzzles are opened in time, and at least this many are not
PRIME_BITS = 256
DEADLINES = [10, 15, 20, 30, 50, 80, 120, 200, 300, 400]  # thousandths of a second
MACHINES = [1, 1, 10, 100, 1000]
MARGIN = 4      # squaring alone takes at most 1/4 of the deadline, or at least 4 times the deadline
BUDGET = 450    # the longest expected time of one game, in thousandths of a second
TRIES = 3

RULES = yes_or_no("puzzle", "True if the solver opens the puzzle before its deadline, False if not.",
                  "that it is opened in time", "that it is not opened in time")

random = secrets.SystemRandom()


# ---------- The puzzle ----------

def _is_prime(number):
    """Miller-Rabin with 40 random bases."""
    if any(number % small == 0 for small in (3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47)):
        return False
    odd, twos = number - 1, 0
    while odd % 2 == 0:
        odd, twos = odd // 2, twos + 1
    for _ in range(40):
        x = pow(2 + secrets.randbelow(number - 3), odd, number)
        if x not in (1, number - 1) and all((x := x * x % number) != number - 1 for _ in range(twos - 1)):
            return False
    return True


def new_modulus(bits=PRIME_BITS):
    """Two different random primes. The two top bits are set, so the product has exactly 2 * bits bits."""
    primes = set()
    while len(primes) < 2:
        number = secrets.randbits(bits) | 3 << (bits - 2) | 1
        if _is_prime(number):
            primes.add(number)
    return tuple(primes)


def shortcut(start, squarings, p, q):
    """The creator's way: make the exponent 2^squarings small first, then compute one power."""
    return pow(start, pow(2, squarings, (p - 1) * (q - 1)), p * q)


def _seal(message, end_value, size):
    key = hashlib.sha256(end_value.to_bytes(size, "big")).digest()
    stream = hmac.digest(key, b"stream", "sha256")
    body = bytes(a ^ b for a, b in zip(message.encode(), stream))
    return body, hmac.digest(key, b"tag" + body, "sha256")


def _unseal(sealed, end_value, size):
    key = hashlib.sha256(end_value.to_bytes(size, "big")).digest()
    body, tag = sealed
    if not hmac.compare_digest(tag, hmac.digest(key, b"tag" + body, "sha256")):
        return None
    return bytes(a ^ b for a, b in zip(body, hmac.digest(key, b"stream", "sha256"))).decode()


def square_until(start, squarings, n, seconds):
    """Square again and again, and look at the clock after every 200 squarings. Return (value, done, time)."""
    x, done, begin = start % n, 0, perf_counter()
    while True:
        for _ in range(min(200, squarings - done)):
            x = x * x % n
        done = min(done + 200, squarings)
        used = perf_counter() - begin
        if done == squarings or used > seconds:
            return x, done, used


def measure_rate(n):
    """Squarings per second on this computer now. A pause makes a measurement too low, so the best of three counts."""
    return round(max(done / used for _, done, used in (square_until(n - 3, 10**12, n, 0.02) for _ in range(3))))


# ---------- Drawing a game ----------

def read_puzzle(puzzle, rate):
    """On paper: is it opened in time? Then the same question for two careless readers."""
    alone = 1000 * puzzle["squarings"] / rate  # in thousandths of a second
    return (puzzle["knows_factors"] or alone < puzzle["deadline_ms"],
            alone < puzzle["deadline_ms"],                                                  # forgets the shortcut
            puzzle["knows_factors"] or alone / puzzle["machines"] < puzzle["deadline_ms"])  # splits the work


def expected_cost(puzzle, rate):
    """How long the lab will be busy with this puzzle, in thousandths of a second."""
    return 1 if puzzle["knows_factors"] else min(1000 * puzzle["squarings"] / rate, puzzle["deadline_ms"])


def _random_puzzle(name, opened, rate):
    knows_factors = opened and secrets.randbelow(5) < 2
    # The shortcut takes a few milliseconds on a slow device, so its deadlines start at 30.
    deadline = secrets.choice([time for time in DEADLINES if time >= 30] if knows_factors else DEADLINES)
    if opened and not knows_factors:
        share = 1 / (MARGIN * 3 ** random.random() ** 2)  # from 1/12 to 1/4 of the deadline
    else:
        share = MARGIN * 100 ** random.random() ** 3  # from 4 to 400 times the deadline, more often near 4
    squarings = float(f"{share * deadline * rate / 1000:.2e}")  # three digits are enough
    return {"name": name, "squarings": int(squarings), "deadline_ms": deadline,
            "machines": secrets.choice(MACHINES), "knows_factors": knows_factors}


def draw_puzzles(rate):
    """Draw the answers first, then puzzles that have them and that catch the careless readers."""
    answers = draw_answers(len(PUZZLES), LEAST)

    def some(opened, wanted):
        """Puzzles for all places with this answer. One of them has to be the wanted kind."""
        while True:
            puzzles = [_random_puzzle(name, opened, rate) for name, answer in zip(PUZZLES, answers) if answer == opened]
            if any(map(wanted, puzzles)):
                return puzzles

    while True:
        # One puzzle is in time only because of the shortcut. One is late although the machines, if they
        # could split the work, would be in time.
        in_time = some(True, lambda puzzle: puzzle["knows_factors"])
        too_late = some(False, lambda puzzle: read_puzzle(puzzle, rate)[2])
        squared = [puzzle["squarings"] for puzzle in in_time if not puzzle["knows_factors"]]
        # Neither the number of squarings alone nor the deadline alone tells the answers apart.
        if (squared and max(squared) > min(puzzle["squarings"] for puzzle in too_late)
                and max(puzzle["deadline_ms"] for puzzle in too_late) > min(puzzle["deadline_ms"] for puzzle in in_time)
                and sum(expected_cost(puzzle, rate) for puzzle in in_time + too_late) <= BUDGET):
            return sorted(in_time + too_late, key=lambda puzzle: puzzle["name"])


# ---------- Running it ----------

def _try_once(puzzle, start, sealed, p, q):
    n, size, limit = p * q, PRIME_BITS // 4, puzzle["deadline_ms"] / 1000
    if puzzle["knows_factors"]:
        begin = perf_counter()
        value = shortcut(start, puzzle["squarings"], p, q)
        used, done = perf_counter() - begin, puzzle["squarings"]
    else:
        value, done, used = square_until(start, puzzle["squarings"], n, limit)
    opened = done == puzzle["squarings"] and used <= limit and _unseal(sealed, value, size) is not None
    return opened, done, used


def solve(puzzle, p, q, rate):
    """Lock a fresh message, let the solver work until the deadline, and say what happened."""
    start = 2 + secrets.randbelow(p * q - 3)
    sealed = _seal(f"Message of {puzzle['name']}", shortcut(start, puzzle["squarings"], p, q), PRIME_BITS // 4)
    for _ in range(TRIES):
        opened, done, used = _try_once(puzzle, start, sealed, p, q)
        # All times leave a margin of 4. So a result that does not fit the measured rate means that the
        # computer paused or changed its speed in the meantime, and the solver gets another try.
        if opened == read_puzzle(puzzle, rate)[0]:
            break
    else:
        raise RuntimeError("This computer now works at a very different speed than when the lab measured it. "
                           "Close other programs and run again.")
    name, squarings, deadline = puzzle["name"], puzzle["squarings"], puzzle["deadline_ms"]
    if puzzle["knows_factors"]:
        return Outcome(opened, f"The solver of {name} knows the factors. The shortcut took {1000 * used:.1f} ms instead of "
                               f"{squarings:,} squarings, and its key opened the message.")
    if opened:
        return Outcome(True, f"The solver of {name} finished {squarings:,} squarings in {1000 * used:.0f} ms, before the "
                             f"deadline of {deadline} ms. The key was the same as with the shortcut, and it opened the message.")
    others = "" if puzzle["machines"] == 1 else " More machines did not help, because every squaring needs the result before it."
    return Outcome(False, f"At the deadline of {deadline} ms, the solver of {name} had finished {done:,} of "
                          f"{squarings:,} squarings.{others}")


def create_game(exercise, puzzles=None, rate=None):
    """`puzzles` may be a list made for `rate`. The kit's own tests use this."""
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    p, q = new_modulus()
    rate = rate or measure_rate(p * q)
    puzzles = puzzles or draw_puzzles(rate)
    info = {"modulus_bits": (p * q).bit_length(), "squarings_per_second": rate, "puzzles": puzzles}
    return Game(RULES, Round(info, [f"puzzle {puzzle['name']}" for puzzle in puzzles],
                             lambda: [solve(puzzle, p, q, rate) for puzzle in puzzles]))
