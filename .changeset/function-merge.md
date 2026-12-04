---
"everystate": patch
---

`f @@ g` no longer sorts when the keys of both functions are all numbers or all strings (the usual `(k :> v) @@ f`): the two domains are already in order and are merged in one pass. Values that are already known to the search are no longer copied when a value containing them is recorded. On a model with temporal properties that grows a function of 40 keys this way (a cut-down TestMCReachability from tlaplus/Examples, 361,098 states), one worker executes 5.8% fewer instructions (33.28 to 31.33 billion), which is also 1.4% fewer than 0.4.6, at the same memory. Results are unchanged.
