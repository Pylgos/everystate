---
"everystate": patch
---

Models with an action property (`[][A]_v`, also the step part of a refinement such as `Abs!Spec`) check much faster. A property is no longer evaluated on every step: it is evaluated once for each combination of the values it reads, and the search keeps its fast path. On a 1.36-million-state Philosophers model with a property over one variable, one worker goes from 20 s to 9 s and four workers from 6.4 s to 3.1 s, the same as without the property. A property that reads most of the state, or one that uses ENABLED, still costs an evaluation per step. Results are unchanged.
