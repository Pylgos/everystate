---
"everystate": patch
---

`Print` and `PrintT` break a value that is longer than 80 columns into lines, exactly as TLC's pretty-printer does (states in a trace already were), and so do the message of `Assert`, of a function applied outside its domain and of a standard operator given an argument of the wrong kind. A script that reads one printed value per line should print `ToString(v)`, which stays on one line.
