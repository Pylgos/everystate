---
"everystate": patch
---

Models with invariants check faster, often several times. An invariant is no longer evaluated on every new state: each of its conjuncts is skipped when the step changed nothing it reads, and otherwise evaluated once for each combination of the values it reads. With a `TypeOK` of one conjunct per variable, most states need no evaluation at all. Two-phase commit with 7 participants (282,251 states): 3.6 s to 0.9 s; MCbtree: 17.0 s to 10.2 s; a 1.2-million-state model with eight invariants: 33.9 s to 10.0 s (one worker, on a busy machine; the ratios are what to read). Results are unchanged, with any number of workers.
