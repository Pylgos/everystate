---- MODULE V ----
EXTENDS Naturals
VARIABLES x, y
Init == x \in 0..2 /\ y = 0
A == x < 4 /\ x' = x + 1 /\ y' = y
B == x = 2 /\ x' = x + 1 /\ y' = 1 - y
C == \E d \in 1..2 : x > 0 /\ x < 4 /\ x' = x + d /\ y' = y
Next == A \/ B \/ C
NextD == (x < 3 /\ x' = x + 1 /\ y' = y) \/ (x = 1 /\ x' = 3 /\ y' = y)
NextS == A \/ B \/ C \/ (x = 5 /\ x' = 2 /\ y' = y)
Inv0 == x # 1
Inv4 == x < 4 \/ y = 0
InvE == x < 4 \/ y + "a" = 3
AP == [][x' # 5 \/ y = 0]_<<x, y>>
APseen == [][~(x = 5 /\ x' = 2)]_<<x, y>>
Bad == x' = IF x = 3 THEN x + "a" ELSE x + 1
NextE == (x < 4 /\ Bad /\ y' = y) \/ B
Spec == Init /\ [][Next]_<<x, y>>
SpecF == Init /\ [][Next]_<<x, y>> /\ WF_<<x, y>>(A)
Live == <>(x = 9)
LiveF == <>(y = 1)
====
