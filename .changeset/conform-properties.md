---
"everystate": patch
---

`everystate conform` checks the `PROPERTY` entries of the configuration, not only its `INVARIANT`s: an action property `[][A]_v` on every step of the recorded behaviour, unlogged steps included, and a state predicate on its initial state. A run that violates one is reported with the behaviour up to that point and exit status 13 (`-json`: status `property`), where it used to pass. When the trace matches several behaviours of the spec, that is a verdict only if every one of them has a violation; otherwise the run conforms and a note says so. Temporal formulas (liveness, fairness) cannot be checked on a finite run: a pass now names them in a note.
