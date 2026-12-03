---- MODULE B ----
EXTENDS Naturals, BExt
INSTANCE BIn WITH z <- x
J(k) == INSTANCE BIn WITH z <- x + k
A(p) == /\ x < 4
        /\ x' = x + p
St(v) == v < 2 /\ x' = v + 2
Sub == \/ A(1)
       \/ \E q \in {1, 2} : \/ A(q + 1)
                           \/ (x = q /\ x' = 0)
Lt == LET r == x + 1
          W(i) == x' = i /\ x = 3
      IN \/ W(r)
         \/ \E j \in {7, 8} : W(j)
Wrap == Sub
Next == \/ Wrap
        \/ St(x)
        \/ Lt
        \/ Ext
        \/ Un
        \/ J(1)!Un
        \/ J(1)!Dis
        \/ Dis
        \/ IF x = 9 THEN x' = 0 ELSE x' = 9 /\ x = 100
Init == x = 0
Spec == Init /\ [][Next]_x
Spec2 == x \in {0, 1} /\ x < 5 /\ [][\E i \in {1, 2} : A(i) \/ x' = 0]_x
Spec3 == (x = 0 \/ x = 1) /\ [][Sub]_x
====
