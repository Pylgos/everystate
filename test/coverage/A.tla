---- MODULE A ----
EXTENDS Naturals
VARIABLES x, y
Init == x \in 0..5 /\ y = 0 /\ x > 2
Inc == x < 9 /\ x' = x + 1 /\ y' = y
Dec == x > 0 /\ x' = x - 1 /\ y' = 1 - y
Next == Inc \/ Dec
Inv == x < 6
Con == x < 5
ACon == x' # 1
Spec == Init /\ [][Next]_<<x, y>> /\ WF_<<x,y>>(Inc)
Live == <>(x = 4)
AP == [][x' # x]_x
Inv7 == x < 7 \/ y = 1
====
