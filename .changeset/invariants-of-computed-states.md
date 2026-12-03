---
"everystate": patch
---

Models whose invariants read strings or model values check faster. A conjunct of an invariant is skipped when the step changed nothing it reads or when it was already evaluated for the same values, but a new state whose step had to be computed (not taken from the cache of steps) was never recognised, so all its invariants were evaluated. It is now. MCbtree (374,727 states): 4.5 s to 3.4 s with one worker, 1.43 s to 1.14 s with four; a reader queue model with 1.2 million states: 5.2 s to 3.4 s. Results are unchanged.
