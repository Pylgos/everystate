---- MODULE Cov ----
EXTENDS Naturals
VARIABLES x, y
I == INSTANCE Inner
Init == \/ x = 0 /\ y = 0
        \/ x = 1 /\ y = 0
Inc(p) == x < 3 /\ x' = x + p /\ y' = y
Flip == LET t == 1 - y IN y' = t /\ x' = x
Never == x > 10 /\ x' = 0 /\ y' = y
Two == \/ x = 2 /\ x' = 0 /\ y' = y
       \/ x = 3 /\ x' = 1 /\ y' = y
Emp == \E q \in {} : x' = q /\ y' = y
Next == \/ \E p \in 1..2 : Inc(p)
        \/ Flip
        \/ Never
        \/ Two
        \/ Emp
        \/ I!Reset
        \/ (x = 4 /\ x' = 4 /\ y' = 1 - y)
Inv == x < 5
Inv2 == x < 3
====
