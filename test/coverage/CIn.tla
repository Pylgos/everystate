---- MODULE CIn ----
EXTENDS Naturals
VARIABLE z
CONSTANT c
Un == z = 0 /\ z' = 1
Up == z = 2 /\ z' = 3
Dis == \/ z = 1 /\ z' = 2
       \/ z = 3 /\ z' = 4
Par == \/ z = c - 1 /\ z' = c
       \/ z = c + 20 /\ z' = 0
====
