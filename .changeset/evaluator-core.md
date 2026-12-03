---
"everystate": patch
---

The evaluator is faster on three kinds of model. A recursive operator that takes the elements of a set one at a time (`IF S = {} THEN .. ELSE LET x == CHOOSE x \in S : TRUE IN f[x] + Sum(f, S \ {x})`, with `+`, `-`, `*`, `\o` or another operator of a standard module) now runs as a loop over the set: GameOfLife (65,536 states) goes from 4.9 s to 3.4 s. Tuples and records are compared without the general comparison's overhead, and the table of permuted values is no longer hashed twice: a Paxos model with SYMMETRY goes from 0.58 s to 0.52 s. One worker, CPU time. Results, errors and messages are unchanged.
