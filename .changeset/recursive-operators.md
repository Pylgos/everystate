---
"everystate": patch
---

Recursive operators are faster. A `RECURSIVE` operator is now compiled like the rest of an action or invariant instead of being handed to the slower evaluator at every call, and a function passed to one (`Sum(f, S)` with `f[x \in S] == ...`) is applied at the points asked for instead of being built. With one worker, GameOfLife takes 4.9 s of CPU time instead of 7.4 s and MCbtree 1.2 s instead of 3.3 s; results are unchanged. A recursion a few levels short of the depth limit of 6000 is now reported the same way with and without `EVERYSTATE_EVAL=tree`.
