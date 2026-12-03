---- MODULE W ----
EXTENDS Naturals
VARIABLES x
Init == x \in {5, 0}
A == x < 3 /\ x' = x + 1
B == x = 1 /\ x' = 3
Next == A \/ B
Spec == Init /\ [][Next]_x
Safe == [](x < 2)
I0 == x = 0
Spec0 == I0 /\ [][Next]_x
Safe3 == [](x < 3)
SafeT == [](x = 1 => [](x < 2))
NoV == x' = x
SpecN == Init /\ [][NoV]_x
====
