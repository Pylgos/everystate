---
"everystate": patch
---

`-generate` runs TLC's generator instead of being refused: like `-simulate`, but a step makes one successor of the chosen action by random choices (at each `\/`, `\E` and `x' \in S`) instead of all of them, which is what the statistics specifications of tlaplus/Examples ask for with `ASSUME TLCGet("config").mode = "generate"`. The states counted, the messages and the exit status follow TLC's (DiningPhilosophers_stats with `num=10`: 1001 states; SimTokenRing and SimKnuthYao run and write their CSV files), with the difference `-simulate` has: a deadlock is reported only for a state with no successor at all. The numbers for a given seed are not TLC's, but the choices have its distribution: over 80,000 behaviours of DiningPhilosophers_stats the share of eating philosophers is 0.7143 against TLC's 0.7145. `TLCGet("revision").timestamp` is now that of the TLC build everystate follows (it was 0), so a specification that requires a recent TLC with it is accepted.
