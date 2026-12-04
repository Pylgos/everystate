---- MODULE FcnMerge ----
EXTENDS Integers, Sequences, TLC
ASSUME (2 :> "a") @@ (1 :> "b" @@ 3 :> "c") = <<"b", "a", "c">>
ASSUME (2 :> 0 @@ 5 :> 0) @@ [i \in {1, 2, 4, 5, 7} |-> i] = [i \in {1, 2, 4, 5, 7} |-> IF i \in {2, 5} THEN 0 ELSE i]
ASSUME [i \in {1, 2, 4, 5, 7} |-> i] @@ (2 :> 0 @@ 5 :> 0 @@ 9 :> 9 @@ 0 :> 0) = [i \in {0, 1, 2, 4, 5, 7, 9} |-> i]
ASSUME <<7>> @@ <<1, 2, 3>> = <<7, 2, 3>>
ASSUME <<1, 2, 3>> @@ <<7>> = <<1, 2, 3>>
ASSUME (0 :> 0) @@ <<1, 2>> = [i \in 0..2 |-> i]
ASSUME [a |-> 1, c |-> 3] @@ [b |-> 2, c |-> 9] = [a |-> 1, b |-> 2, c |-> 3]
ASSUME ("c" :> 3) @@ [a |-> 1, c |-> 0] = [a |-> 1, c |-> 3]
ASSUME DOMAIN ((3 :> 1) @@ (0 :> 1) @@ (2 :> 1) @@ (1 :> 1)) = 0..3
ASSUME (<<1, 2>> :> 1) @@ (<<0, 5>> :> 2 @@ <<1, 2>> :> 3) = [p \in {<<0, 5>>, <<1, 2>>} |-> IF p[1] = 0 THEN 2 ELSE 1]
ASSUME (TRUE :> 1) @@ (FALSE :> 2 @@ TRUE :> 3) = [b \in BOOLEAN |-> IF b THEN 1 ELSE 2]
ASSUME (-3 :> 1 @@ 2 :> 2) @@ (-5 :> 0 @@ -3 :> 9 @@ 2 :> 9 @@ 4 :> 4) = [i \in {-5, -3, 2, 4} |-> IF i = -5 THEN 0 ELSE IF i = -3 THEN 1 ELSE i]
VARIABLES l, s, n
Init == l = <<>> /\ s = <<>> /\ n = 0
\* each function is built by @@ and by a function constructor: the two give one state
Put(f, k) == {(k :> n) @@ f, [x \in DOMAIN f \cup {k} |-> IF x = k THEN n ELSE f[x]]}
Next == /\ n < 4
        /\ \E k \in {1, 2, 3, 5} : l' \in Put(l, k)
        /\ \E k \in {"b", "a", "d"} : s' \in Put(s, k)
        /\ n' = n + 1
Inv == /\ \A k \in DOMAIN l : l[k] < 4 /\ (l[k] = 3 => n = 4)
       /\ DOMAIN s \subseteq {"a", "b", "d"}
====
