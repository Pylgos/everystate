---- MODULE F ----
EXTENDS Naturals
VARIABLES x, y
Init == x = 0 /\ y = 0
A(c) == x < 2 /\ x' = x + c /\ y' = y
B(c) == y < 2 /\ y' = y + c /\ x' = x
Next == \E c \in {1, 2} : A(c) \/ B(c)
P == x < 2 /\ x' = x + 1 /\ y' = y
Q == y < 2 /\ y' = y + 1 /\ x' = x
NextP == P \/ Q
v == <<x, y>>
S1 == Init /\ [][Next]_v /\ WF_v(B(1))
S2 == Init /\ [][Next]_v /\ \A c \in {1, 2} : WF_v(B(c))
S3 == Init /\ [][NextP]_v /\ WF_v(Q)
S4 == Init /\ [][Next]_v /\ WF_v(Next)
S5 == Init /\ [][Next]_v /\ SF_v(\E c \in {1, 2} : B(c))
S6 == Init /\ [][Next]_v
L == <>[](x + y >= 0)
====
