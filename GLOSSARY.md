# Glossary

Domain terms for the expense tracker. Definitions only; implementation details live elsewhere.

## Monthly budget

A recurring amount, in USD, that a user plans to spend in each calendar month. There is one total monthly budget, and an optional monthly budget for each expense category. Each applies to every month until changed, with no rollover of unused amounts.

_Avoid:_ limit, goal, allowance.

## Spent

The total of expense transactions dated in the current calendar month, using the UTC date stored on each transaction. Income transactions are never counted.

_Avoid:_ used, expenses (which refers to the all-time total).

## Remaining

The monthly budget minus Spent. It can be negative when spending exceeds the budget.

## Month boundary

A transaction belongs to the calendar month of its stored UTC date. A transaction recorded late in the evening local time can therefore fall into the following month.
