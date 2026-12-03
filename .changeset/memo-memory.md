---
"everystate": patch
---

Less memory in two places where 0.4.7 and later used more than 0.4.6. The record of the value combinations an invariant or action property was found to hold for took about 60 bytes and an allocation per combination, in every worker; it now takes 4 bytes per value read plus 8 to 16. And with several workers, states cross threads as bytes in which a string is now a short code again (one byte for the first 127 strings a check uses) instead of its number in the string table, which had become two bytes when the table started to follow TLC's. Peak memory on the TLA+ examples: MCPaxosSmall (an action property, 447,512 combinations) 128 MiB instead of 146 with one worker; SimpleRegular 161 instead of 171, MCNanoMedium 262 instead of 289 and PaxosCommit 1181 instead of 1278 with four workers. Instruction counts on the benchmark models are within 0.05 % or lower (SimpleRegular 1.2 % lower). Results are unchanged.
