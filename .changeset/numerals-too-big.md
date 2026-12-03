---
"everystate": patch
---

A numeral above 2147483647 (in any radix) or a decimal anywhere in the modules outside proofs now stops the run with TLC's error (`TLC can't handle a number this big.` or `TLC can't handle real numbers.`, followed by the numeral) instead of being computed with, so `-2147483648` can no longer be written as a literal, as in TLC. A number too big in the configuration file is TLC's `NumberFormatException`, and `(-2147483647 - 1) \div (-1)` is TLC's overflow error instead of 2147483648.
