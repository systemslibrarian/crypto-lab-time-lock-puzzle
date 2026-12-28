"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import unittest
from collections import Counter
from unittest import mock

from kit_checks import ROOT, FrameChecks, oracle, run_game

FIXTURE = json.loads((ROOT / "fixtures" / "puzzles.json").read_text(encoding="utf-8"))
RATE = FIXTURE["squarings_per_second"]


class TimeLockPuzzleTests(FrameChecks, unittest.TestCase):
    EXERCISE = "open-in-time"
    SOLUTION = STARTER = "open_in_time.py"
    # This program divides the work between the machines.
    CONTROL = ('puzzle["squarings"] / rate', 'puzzle["squarings"] / rate / puzzle["machines"]')
    WRONG_ITEMS = (1, 0, "True", None, [True])

    def test_puzzles_worked_out_by_hand_are_reproduced(self):
        expected = [one["opened"] for one in FIXTURE["puzzles"]]
        for one in FIXTURE["puzzles"]:
            self.assertEqual(1000 * one["puzzle"]["squarings"] / RATE, one["squaring_time_ms"])
            self.assertEqual(oracle.read_puzzle(one["puzzle"], RATE)[0], one["opened"], one["why"])
        game = oracle.create_game(self.EXERCISE, [one["puzzle"] for one in FIXTURE["puzzles"]], RATE)
        self.assertEqual(self.program()(run_game.open_oracle(game)[0]), expected)

    def test_the_same_puzzles_really_run_on_this_computer(self):
        p, q = oracle.new_modulus()
        rate = oracle.measure_rate(p * q)
        for one in FIXTURE["puzzles"]:
            puzzle = {**one["puzzle"], "squarings": one["puzzle"]["squarings"] * rate // RATE}
            self.assertEqual(oracle.solve(puzzle, p, q, rate).answer, one["opened"], one["why"])

    def test_squaring_and_the_shortcut_give_the_same_value(self):
        for one in (FIXTURE["tiny_puzzle"], FIXTURE["tiny_puzzle_with_long_exponent"]):
            p, q, start, values = one["p"], one["q"], one["start"], one["values"]
            for count, value in enumerate(values, 1):
                self.assertEqual(oracle.square_until(start, count, p * q, 1)[:2], (value, count))
                self.assertEqual(oracle.shortcut(start, count, p, q), value)
        p, q = oracle.new_modulus()
        self.assertEqual((p * q).bit_length(), 512)
        for count in (0, 1, 199, 200, 201, 5000):
            self.assertEqual(oracle.square_until(7, count, p * q, 9)[0], oracle.shortcut(7, count, p, q))

    def test_only_the_end_value_opens_the_message(self):
        sealed = oracle._seal("Message", 49, 64)
        self.assertEqual(oracle._unseal(sealed, 49, 64), "Message")
        self.assertIsNone(oracle._unseal(sealed, 246, 64))

    def test_the_program_that_forgets_the_shortcut_loses_every_game(self):
        program = self.program('if puzzle["knows_factors"]:', "if False:")
        self.assertFalse(any(run_game.play(program, self.EXERCISE).won for _ in range(6)))

    def test_every_game_leaves_the_margin_and_all_answers_are_equally_likely(self):
        answers = Counter()
        for number in range(2000):
            rate = (300_000, 2_000_000, 9_000_000)[number % 3]
            puzzles = oracle.draw_puzzles(rate)
            readings = [oracle.read_puzzle(puzzle, rate) for puzzle in puzzles]
            for puzzle, (opened, *_) in zip(puzzles, readings):
                ratio = 1000 * puzzle["squarings"] / rate / puzzle["deadline_ms"]
                self.assertTrue(ratio < 0.26 if opened and not puzzle["knows_factors"] else ratio > 3.9)
                self.assertGreater(puzzle["squarings"], 0)
                self.assertGreaterEqual(puzzle["deadline_ms"], 30 if puzzle["knows_factors"] else 10)
            self.assertLessEqual(sum(oracle.expected_cost(puzzle, rate) for puzzle in puzzles), oracle.BUDGET)
            self.assertTrue(any(one[1] != one[0] for one in readings) and any(one[2] != one[0] for one in readings))
            answers[tuple(one[0] for one in readings)] += 1
        # C(6,2) + C(6,3) + C(6,4) = 50 lists, 40 games each on average. 6 is about one deviation.
        self.assertEqual(len(answers), 50)
        self.assertTrue(all(4 < count < 95 for count in answers.values()))

    def test_a_pause_gives_another_try_and_a_changed_speed_stops_the_run(self):
        one = FIXTURE["puzzles"][0]
        real, calls = oracle._try_once, []

        def paused_once(puzzle, *rest):
            calls.append(1)
            return (False, 200, 0.3) if len(calls) == 1 else real(puzzle, *rest)

        p, q = oracle.new_modulus()
        rate = oracle.measure_rate(p * q)
        puzzle = {**one["puzzle"], "squarings": one["puzzle"]["squarings"] * rate // RATE}
        with mock.patch.object(oracle, "_try_once", paused_once):
            self.assertTrue(oracle.solve(puzzle, p, q, rate).answer)
        with mock.patch.object(oracle, "_try_once", lambda *_: (False, 200, 0.3)):
            with self.assertRaisesRegex(RuntimeError, "very different speed"):
                oracle.solve(puzzle, p, q, rate)


if __name__ == "__main__":
    unittest.main()
