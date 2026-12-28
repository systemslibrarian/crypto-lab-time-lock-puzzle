def predict(scenario) -> list[bool]:
    info = scenario.info()
    rate = info["squarings_per_second"]

    answers = []
    for puzzle in info["puzzles"]:
        # Every squaring needs the result of the one before. So the squarings follow one after
        # another, and "machines" does not change the time.
        time_ms = 1000 * puzzle["squarings"] / rate
        if puzzle["knows_factors"]:
            # With the factors of N the solver computes one power instead. That is almost no time.
            time_ms = 0
        answers.append(time_ms < puzzle["deadline_ms"])
    return answers
