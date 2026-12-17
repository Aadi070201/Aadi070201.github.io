# PokerBot: Kuhn poker agent with card recognition

> **The source code is private.** This was a group project for a TU/e course. If you would like to see the code, email me at aadi070201@gmail.com.
>
> Play against the bot on my portfolio, [aadi070201.github.io](https://aadi070201.github.io/#lab).

An agent that plays a simplified version of poker (Kuhn poker) against other teams' bots over gRPC. Cards are dealt as **images**, so the agent first has to recognise its card before it can decide to bet, call, check or fold.

## What we built

- **Card classifier** (`model.py`). A small CNN in Keras (two conv and pooling blocks, then dense layers) that recognises the dealt card image. Training data comes from generated card images (`data_sets.py`), and an accuracy heatmap shows which cards get confused.
- **Betting strategies** (`agent.py`). Separate strategies for the 3-card and 4-card versions of the game. They adapt to the opponent by tracking whether it plays tight, aggressive or extremely aggressive, with a safe fallback action.
- **Tests** (`test/`). pytest suites for the agent, model, datasets and game state.

## Stack

Python, TensorFlow/Keras, gRPC, pytest
