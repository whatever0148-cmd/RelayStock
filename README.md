# RelayStock

[Open the live demo](https://whatever0148-cmd.github.io/RelayStock/)

![The RelayStock interface](preview.jpg)

An offline purchasing exception planner for a live events crew. The main stage needs 48 power packs and has 12 available. The crew can split the missing 36 across three depots. Every price, lane, delivery and stock event is simulated.

## Run locally

Open **index.html** in a modern browser. Keep the CSS and four JavaScript files beside it. No package install, server, account, API key or network connection is required. For the regression suite, run `node test.js` in this folder. Tested with Node 24.

Use **Reset** to clear this app's local scenario, trace and draft before starting. It has no access to supplier accounts. No real inventory is held, no payment is taken and no order is sent.

## Reproduce the exception

1. Start on the default plan. Open **Risk model** to inspect the fitted branches for each proposed shipment. The graphic labels road segments. The manifest includes preparation time.
2. Set **Max late share** to 100. Keeping the arrival and budget limits, the plan falls to $504. Reset to restore the 15% cap.
3. Select **Run dry reservation**, then **Recheck dry reservation**. Inspect the draft and trace. The same inputs reuse one local draft.
4. Select **Cut Quay stock to 8**. Quay can no longer fill 20. The agent rejects the old reservation, checks routes, quotes again, scores new quantities, enumerates splits and verifies one replacement draft.
5. Select **Close Foundry lane**. Only 32 packs remain reachable. The agent withdraws the draft and blocks reservation. Restoring Quay leaves a valid $672 alternative. After a blocked plan a new dry reservation needs a click.

| Policy or event | Foundry | Quay | Summit | Cost | Last arrival | Expected late share |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lowest price with reachable stock | 30 | 6 | 0 | $492 | 56 min | 35.03% |
| Meet time and budget only | 27 | 9 | 0 | $504 | 55 min | 31.98% |
| Meet all three limits | 12 | 20 | 4 | $602 | 50 min | 14.94% |
| Quay reduced to 8 | 12 | 8 | 16 | $662 | 50 min | 14.94% |
| Foundry closed, normal Quay | 0 | 24 | 12 | $672 | 34 min | 11.26% |

The $110 premium is a modelled trade-off. No loss prevention, savings or field performance has been measured.

## What runs

- **tree.js** generates reproducible synthetic delivery records. No supplier records are used. A seeded linear congruential generator creates 3,600 training rows (18431) and 1,200 held-out rows (93775). Each row has 10 to 60 road minutes, 1 to 36 packs, 0 to 5 queued jobs and a binary delay label. The simulated probability starts at 3.5%, plus 29 points for at least 36 road minutes, 23 for four or more queued jobs and 12 for over 20 units. A random draw generates each outcome.
- A CART classifier is trained at startup. It chooses thresholds by weighted Gini reduction with at most three splits along a path and at least 40 training rows per leaf. Predictions use (late + 1) / (count + 2). The generator's probability rule is never called by the purchasing agent.
- **agent.js** reads inventory, searches the directed lane graph for minimum road time and asks price, capacity and prediction tools for each usable whole quantity. It enumerates every split meeting demand exactly. There is at most one shipment per supplier. Each shipment adds $18 and runs in parallel. Arrival is road minutes plus two minutes per queued job plus one minute per three units rounded up.
- The agent rejects splits over the budget, latest planned arrival or expected late pack share. It minimises price, then risk, then arrival, then enumeration order. Risk is the sum of quantity times predicted delay probability divided by the shortfall. It estimates the fraction of packs missing their quoted ETA, **not** the chance that any delivery misses the crew's deadline. Rounding is for display only.
- **app.js** observes edits and disruptions. Before a simulated reservation it rechecks current stock, prices and routes. Changed supply triggers one fresh search and a bounded retry. Editing constraints withdraws a stale draft. With no feasible plan it writes no draft. An unchanged request returns the same draft. One versioned browser storage entry holds the scenario, draft and latest 100 trace entries. Reload recomputes and validates the draft. Storage availability for local files varies by browser. If blocked, the session stays in memory. Use one tab, as the simulation has no cross-tab lock.
- **drawing.js** renders the same lane IDs and road times used by the route tool as a custom SVG dispatch map. Contours, trucks, buildings and stage are illustrative. **index.html** and **style.css** present the controls and manifest.

## Checks and limits

The test Brier score, mean squared error of probability against the binary outcome, was **0.18508** for the tree and **0.21395** for a constant predicting the training delay fraction (1,141 / 3,600). Lower is better. Both samples use the same artificial process. This result says nothing about reliability with real couriers.

An independent triple loop recomputes costs, route times and eligibility using the same fitted predictor. It agreed with all three policies over 1,680 scenarios and 84,840 complete splits. Tests also cover deterministic training, restoration, stale state, impossible inputs, route loss and idempotency.

No live feeds, clock progression, correlated traffic model, payment, supplier API or LLM. Real use would need actual historical records, out-of-time validation, inventory locks, supplier confirmation, authentication and purchasing approval. The small exact search is for this three-supplier exercise.

## Development and credit

See [development notes](Development.md) for the implementation sequence and checks. Procurement Wizard (Prague) was the conceptual reference for purchasing assistance. The live events scenario, decision tree, solver, artwork and code were generated for RelayStock. No outside code, art or data was imported.

Muhammad Ahmad requested the project campaign and set the design quality goals. OpenAI Codex generated the concepts, scenario, design, illustrations, development, tests, documentation and interactive demos. Codex ran the checks. The technical video and submission are separate from this build.
