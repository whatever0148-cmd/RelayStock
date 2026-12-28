# RelayStock development notes

## Start with one decision

The task was to cover a shortfall before a crew deadline. A low price can conceal two different failures. Travel and preparation can already exceed the deadline, or a quote can fit while its predicted delay rate is too high. Keeping the cheapest and time-only alternatives visible makes that distinction testable.

## Build the model before the interface

Codex implemented a seeded simulator, held back a second seed and trained a shallow classification tree. The tree only sees road time, quantity and queue depth at prediction time. A constant training rate provides a baseline. The interface displays leaf counts so the buyer can inspect the evidence behind each selected quote.

## Connect tools to decisions

A route search runs on the same directed lanes drawn on screen. The agent precomputes one price, arrival and risk quote per usable quantity. Two nested loops choose Foundry and Quay quantities. The remaining demand fixes Summit's quantity. For the original 36 packs, this left 526 complete splits and 185 that passed every limit.

The distinction between prediction and optimisation matters. The tree never assigns an order. It estimates delay for one proposed shipment. The constrained search chooses the least expensive complete order.

## Test a failure after the first decision

The reservation tool checks the proposed quantities against a fresh snapshot. Stock loss triggers a new decision, an obsolete draft is withdrawn and the agent checks the replacement once. A second disruption makes a complete order impossible. Retaining the earlier draft at that point would mislead the crew.

## Check the implementation

Codex compared the solver with an independent three-loop enumeration, including zero shortfalls and impossible limits. An isolated WebKit session exercised the real page at desktop and phone widths, including repeated reservation, stock loss, closure and a changed risk limit. Inspection led to larger route labels and a separate explanation of the price without the risk constraint.

The main lesson was that the cheapest quote alone is an incomplete comparison. With only the arrival and budget limits the cost is $504. The risk cap accounts for another $98. These figures explain this simulator and do not measure commercial value.

OpenAI Codex generated the concept, design, implementation, tests, documentation and interactive demonstrations. Muhammad Ahmad requested the campaign and design quality goals.
