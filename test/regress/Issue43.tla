---- MODULE Issue43 ----
(* Pos is an invariant twice: of the instance, where it is about `a` and holds, and inside Other, *)
(* where it is about `x` and fails. The first says nothing about the second.                      *)
EXTENDS Issue43Base
VARIABLE a
I == INSTANCE Issue43Base WITH x <- a
Init == x = 0 /\ a = 0
Next == x < 5 /\ x' = x + 1 /\ a' = a
Spec == Init /\ [][Next]_<<x, a>>
IProp == I!Prop
Other == Pos /\ a = 0
RootProp == []Other
====
