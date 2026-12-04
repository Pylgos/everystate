---
"everystate": patch
---

`f @@ g` no longer sorts when the keys of both functions are all numbers or all strings (the usual `(k :> v) @@ f`): the two domains are already in order and are merged in one pass. On a model with temporal properties that grows a function of 40 keys this way (a cut-down TestMCReachability from tlaplus/Examples, 361,098 states), one worker executes about 4% fewer instructions, at the same memory. Results are unchanged.
