---
"everystate": patch
---

Less memory in two places where versions after 0.4.6 used more, both mostly with several workers. A worker's record of the value combinations an invariant or action property was found to hold for now takes 4 bytes per value read plus 8 to 16 per combination, where it took over 100 bytes and an allocation. And in a state that crosses threads a string is a short code again (one byte for the first 128 strings) instead of its number in the string table, which became two bytes when the table started to follow TLC's. Peak memory on the TLA+ examples with four workers: MCPaxosSmall (an action property) 308 MiB instead of 338, MCNanoMedium 283 instead of 333, PaxosCommit 1187 instead of 1278, SimpleRegular 167 instead of 185; MCPaxosSmall with one worker 128 instead of 146. With an action property and several workers the peak can still be above that of 0.4.6, which searched such models the slow way. Speed and results are unchanged.
