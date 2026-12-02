---
"everystate": patch
---

`everystate -DTLA-Library=DIR[:DIR...] Spec.tla` looks for modules in those directories too, after the directory of the spec, as TLC does with the same option on its `java` command line. The option was accepted and ignored; only `everystate java ...` honoured it.
