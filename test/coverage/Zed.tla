---- MODULE Zed ----
EXTENDS Naturals, Abc
CONSTANT Op(_), K
One == \/ x = 0 /\ x' = 1 /\ UNCHANGED s
Conj == /\ x = 1 /\ x' = 2 /\ UNCHANGED s
Paren == (x = 2 /\ x' = 3 /\ UNCHANGED s) \/ ((x = 3 /\ x' = 4 /\ UNCHANGED s))
Inner2 == x = 4 /\ x' = 5 /\ UNCHANGED s
Outer == Inner2
P(a) == x = a /\ x' = a + 1 /\ UNCHANGED s
MyOp(a) == x = a /\ x' = 0 /\ UNCHANGED s
Dyn == \E i \in s : x = i /\ x' = i + 3 /\ s' = s \ {i}
Tup == \E <<a, b>> \in {<<8, 9>>, <<9, 20>>} : x = a /\ x' = b /\ UNCHANGED s
Nest == \E a \in {20, 21} : \E b \in {a + 1} : \/ x = a /\ x' = b /\ UNCHANGED s
                                              \/ P(a + 10)
Iff == IF x = 22 THEN x' = 23 /\ UNCHANGED s ELSE x = 23 /\ x' = 24 /\ UNCHANGED s
Cas == CASE x = 24 -> x' = 25 /\ UNCHANGED s
         [] OTHER -> FALSE
Lab == lbl:: (x = 25 /\ x' = 26 /\ UNCHANGED s)
Stut == UNCHANGED <<x, s>>
Pr(v) == x = 26 /\ v = 27 /\ UNCHANGED s
Bef == x = 5 /\ x' = 6 /\ UNCHANGED s
Repl == x = 100 /\ x' = 6 /\ UNCHANGED s
Next == \/ One
        \/ Conj
        \/ Paren
        \/ Outer
        \/ P(6)
        \/ Op(7)
        \/ P(6)
        \/ Dyn
        \/ Tup
        \/ Nest
        \/ Iff
        \/ Cas
        \/ Lab
        \/ Stut
        \/ Pr(x')
        \/ Bef
        \/ AbcAct
        \/ \E k \in K : P(k)
Init == x = 0 /\ s = {28, 31}
MCRepl == x = 5 /\ x' = 6 /\ s' = s
====
