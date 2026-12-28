def predict(scenario) -> list[bool]:
    info = scenario.info()
    rate = info["squarings_per_second"]
    print("This device does about", rate, "squarings in one second.")

    answers = []
    for puzzle in info["puzzles"]:
        print(puzzle)
        # TODO: how long does the solver of this puzzle need?
        # Compare that time with puzzle["deadline_ms"]. 1000 ms are one second.
        answers.append(False)

    # One answer for each puzzle, in this order: True if it is opened before its deadline.
    return answers
