---
"everystate": patch
---

Models whose invariants include one another check faster. An invariant that names one listed before it in the configuration (`Inv == TypeOK /\ ...` after `TypeOK`) no longer evaluates that one a second time in every state, and the invariants of initial states run as compiled code like those of other states. Of the tlaplus/Examples benchmark models, SimpleRegular goes from 2.1 s to 1.6 s of CPU time and MCBakery from 6.0 s to 5.2 s; models without such invariants are unchanged. Reading a field of a record with many fields is faster too (6 % on a model that reads all 16 fields of a record, 31 % with 64 fields; nothing measurable for records of up to 8 fields). Results are unchanged.
