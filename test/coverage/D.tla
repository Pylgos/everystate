---- MODULE D ----
EXTENDS Naturals
VARIABLES x, y, z
v == <<x, y, z>>
Next == UNCHANGED v
IA == x \in {0, 1}
IB == y \in {0, 1}
IC == z \in {0, 1}
ID == x + y + z < 2
S1 == x \in {0, 1} /\ y \in {0, 1} /\ z \in {0, 1} /\ [][Next]_v
S2 == IA /\ IB /\ IC /\ ID /\ [][Next]_v
S3 == x \in {0, 1} /\ y \in {0, 1} /\ z \in {0, 1} /\ x + y + z < 2 /\ [][Next]_v
S4 == (IA /\ IB) /\ (IC /\ ID) /\ [][Next]_v
I5 == \/ x = 0 /\ y = 0 /\ z \in {0, 1} /\ z = 0
      \/ IA /\ IB /\ IC /\ ID
I6 == LET q == 1 IN x = q /\ y = q /\ z \in {q, 2}
I7 == \E a \in {0, 1} : x = a /\ y = a /\ z = a /\ a > 0
S8 == I6 /\ x > 0 /\ [][Next]_v
====
