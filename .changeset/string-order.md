---
"everystate": patch
---

Strings are ordered as TLC orders them in more cases, so sets of strings and records print in TLC's order and `CHOOSE` picks TLC's element. TLC puts a string that is spelled like a token it has read before (an identifier, keyword or number of the specification, or of its standard modules `TLC`, `TLCExt`, `Naturals`, `Sequences`, `FiniteSets` and `Integers`, which it always reads) ahead of the other strings: `{"b", "a", "c"}` printed `{"b", "a", "c"}` and now prints `{"a", "b", "c"}`, and `CHOOSE s \in {"zz", "seq", "val"} : TRUE` was `"zz"` and is now `"val"`, which can change the states a model has. Modules are also read in SANY's order (the `Parsing file` lines).
