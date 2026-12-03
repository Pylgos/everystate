---- MODULE BIn ----
EXTENDS Naturals
VARIABLE z
Un == z = 4 /\ z' = 5
Dis == \/ z = 12 /\ z' = 5
       \/ z = 13 /\ z' = 4
====
