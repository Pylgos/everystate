---- MODULE C ----
EXTENDS Naturals
VARIABLE x
CONSTANT c
INSTANCE CIn WITH z <- x
I == INSTANCE CIn WITH z <- x
P(k) == INSTANCE CIn WITH z <- x, c <- k
N == INSTANCE CNo
Init == x = 0
Next == \/ Un
        \/ Dis
        \/ I!Up
        \/ I!Dis
        \/ \E k \in {5, 6} : P(k)!Par
        \/ N!Go(x, x')
        \/ N!Two(x, x')
        \/ \E v \in {40, 41} : N!Two(v, x')
Inv == x < 7
====
