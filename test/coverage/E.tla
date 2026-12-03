---- MODULE E ----
EXTENDS Naturals, Sequences, TLC
VARIABLES x, y
Init == x = 0 /\ y \in {0, 1}
A == x < 5 /\ x' = x + 1 /\ y' = y
F == y' = 1 - y /\ x' = x
Bad == x = 1 /\ y = 1 /\ x' = x + "a" /\ y' = y
Half == x = 1 /\ y = 1 /\ x' = x
Some == y = 1 /\ \E i \in {1, 2, 3} : x' = x + i /\ (i < 3 => y' = y)
NextLast == A \/ F \/ Bad
NextFirst == Bad \/ A \/ F
NextHalf == A \/ F \/ Half
NextSome == A \/ Some \/ F
InitP == x = 0 /\ y \in {0, 1, 2} /\ (y = 1 => y + "a" = 3)
Init3 == x = 0 /\ y \in {1, 0, 2}
InvE == y # 1 \/ y + "a" = 2
ConE == y # 2 \/ y + "a" = 2
Q == x = <<>> /\ y = 0
Put(v) == Len(x) < 2 /\ x' = Append(x, v) /\ y' = y
NextQ == \E v \in {0, 1} : Put(v)
InvQ == Len(x) < 2 \/ x[3] = 0
NextLoud == A \/ (PrintT(<<"at", x, y>>) /\ F)
Inv2 == x < 2
====
