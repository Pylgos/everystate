---
"everystate": patch
---

Sets that are kept as a description are printed as TLC prints them: `SUBSET S` by its elements when S has fewer than 7 (`SUBSET (1..2)` is `{{}, {1}, {2}, {1, 2}}`), `S \X T`, `[S -> T]` and `[a: S]` by their elements when they have fewer than 2000, an empty interval as `{}`, and `SUBSET (1..8)` with its parentheses. This is what `Print`, `PrintT`, `ToString`, a trace and the error messages show.
