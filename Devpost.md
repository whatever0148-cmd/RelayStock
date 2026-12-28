## The cheapest order misses the show

A crew needs 36 more power packs at the main stage. The cheapest split costs $492. The last truck arrives in 56 minutes. Doors open in 55.

## A decision you can break

Run a dry reservation. The agent divides the order across three depots for $602. Cut Quay's inventory to eight. Watch the original reservation disappear and the agent find a $662 replacement. Close Foundry's lane as well. Just 32 packs can reach the stage, so the agent withdraws the draft. Open the trace to see why.

## How the agent decides

One local controller checks inventory, routes and quotes, estimates each shipment's delay risk and tests every feasible split. A shallow decision tree learned from 3,600 simulated deliveries. The solver minimizes cost subject to quantity, time, budget and expected late share. Change the last limit from 15% to 100% and the price drops to $504. The expected late share more than doubles.

## What the tests show

On 1,200 separate simulated deliveries the tree scored 0.18508 against a constant baseline of 0.21395 on Brier score, where lower is better. An independent enumeration checked 84,840 splits across 1,680 scenarios. The model has yet to see real delivery data. Supplier confirmations and real inventory locks would be needed before placing any orders.

## Credits

Muhammad Ahmad set the project direction and quality goals. OpenAI Codex generated the concept, artwork, implementation, tests, documentation and demo. Procurement Wizard inspired the focus on purchasing. All quotes, deliveries and reservations are fictional. Run the app locally by opening index.html.
