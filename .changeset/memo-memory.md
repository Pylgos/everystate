---
"everystate": patch
---

Checks with invariants or action properties use less memory. The record of the value combinations a predicate was found to hold for (which is why such checks got faster in 0.4.7) took about 60 bytes and an allocation per combination, in every worker; it now takes 4 bytes per value read plus 8 to 16. MCPaxosSmall of the TLA+ examples (an action property, 447,512 combinations) peaks at PLACEHOLDER_PX MiB instead of 147 with one worker; SimpleRegular with four workers at 166 MiB instead of 178; a model with two action properties over six values at 123 MiB instead of 153 with four workers. Instruction counts are the same or lower (SimpleRegular 0.7 % lower). Results are unchanged.
