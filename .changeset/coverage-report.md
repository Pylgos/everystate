---
"everystate": patch
---

`-coverage N` now prints TLC's coverage statistics at the end of a check instead of being ignored: a line for the initial predicate and one for each action, `<Name line L, col C to line L, col C of module M>: distinct:generated`, in text and with `-tool`, and a `coverage` array with `-json`. The figures are TLC's with any number of workers, on a clean run and after a violation, an evaluation error or a deadlock; the exceptions (TLC's tableau for `~>`, a temporal counterexample that differs from TLC's) are in CONFORMANCE.md. TLC's lines for variables, invariants and the cost of each subexpression are not printed, and there is no report with `-simulate` (CONFORMANCE.md). Without `-coverage` nothing changes.
