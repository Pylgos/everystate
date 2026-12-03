---- MODULE SetFold ----
(* Recursive operators that take the elements of a set one at a time, which the compiled evaluator   *)
(* runs as loops: every value is kept in the state and compared, in the next one, with the same      *)
(* value computed without recursion. The subtractions and the sequences show the order of the        *)
(* elements and the side the call is on.                                                             *)
EXTENDS Integers, FiniteSets, Sequences
VARIABLES s, prev, acc, nxt

\* a function of the state
sq[i \in 0..9] == i * i + Cardinality(s)

RECURSIVE Sum(_, _), SumL(_, _), Alt(_), AltL(_), Up(_), Down(_), Prod(_), Count(_), Pad(_, _, _),
          Sizes(_), Card(_), Acc(_, _), Twice(_)
Sum(f, S) == IF S = {} THEN 0 ELSE LET x == CHOOSE x \in S : TRUE IN f[x] + Sum(f, S \ {x})
SumL(f, S) == IF S = {} THEN 0 ELSE LET x == CHOOSE y \in S : TRUE IN SumL(f, S \ {x}) + f[x]
Alt(S) == IF S = {} THEN 0 ELSE LET x == CHOOSE x \in S : TRUE IN x - Alt(S \ {x})
AltL(S) == IF S = {} THEN 100 ELSE LET x == CHOOSE x \in S : TRUE IN AltL(S \ {x}) - x
Up(S) == IF S = {} THEN <<>> ELSE LET x == CHOOSE x \in S : TRUE IN <<x>> \o Up(S \ {x})
Down(S) == IF {} = S THEN <<"end">> ELSE LET x == CHOOSE x \in S : TRUE IN Down(S \ {x}) \o <<x>>
Prod(S) == IF S = {} THEN 1 ELSE LET x == CHOOSE x \in S : TRUE IN (x + 1) * Prod(S \ {x})
\* the element is not used
Count(S) == IF S = {} THEN 0 ELSE LET x == CHOOSE x \in S : TRUE IN 1 + Count(S \ {x})
\* the set between two parameters that are passed on
Pad(a, S, b) == IF S = {} THEN <<a>> ELSE LET x == CHOOSE x \in S : TRUE IN <<b, x>> \o Pad(a, S \ {x}, b)
\* a set of sets, with a loop for each element
Sizes(SS) == IF SS = {} THEN 0 ELSE LET T == CHOOSE T \in SS : TRUE IN Sum(sq, T) + Sizes(SS \ {T})
\* not loops: the set is used again, a parameter is passed on changed, the definition is applied twice
Card(S) == IF S = {} THEN 0 ELSE LET x == CHOOSE x \in S : TRUE IN Cardinality(S) + Card(S \ {x})
Acc(S, k) == IF S = {} THEN k ELSE LET x == CHOOSE x \in S : TRUE IN 0 + Acc(S \ {x}, k + x)
Twice(S) == IF S = {} THEN 1 ELSE LET x == CHOOSE x \in S : TRUE IN Twice(S \ {x}) + Twice(S \ {x})

Values == <<Sum(sq, s), SumL(sq, s), Alt(s), AltL(s), Up(s), Down(s), Prod(s), Count(s), Pad("a", s, "b"),
            Sizes(SUBSET s), Sizes({s, {1}, {}}), Card(s), Acc(s, 0), Twice(s), Sum(sq, 1..Cardinality(s)),
            Sum([i \in s |-> i], s)>>

Init == /\ s = {}
        /\ prev = {}
        /\ acc = Values
        /\ nxt = 0
Next == /\ \E i \in 1..4 : s' = IF i \in s THEN s \ {i} ELSE s \cup {i}
        /\ prev' = s
        /\ acc' = Values
        \* an argument that depends on the next state
        /\ nxt' = Sum([i \in s' |-> i], s')
Spec == Init /\ [][Next]_<<s, prev, acc, nxt>>

\* `acc` holds the values of the state before, whose set is `prev`
N == Cardinality(prev)
In(i) == IF i \in prev THEN 1 ELSE 0
S1 == In(1) + 2 * In(2) + 3 * In(3) + 4 * In(4)
S2 == In(1) + 4 * In(2) + 9 * In(3) + 16 * In(4)
\* the elements in ascending order
Srt == CHOOSE q \in [1..N -> prev] : \A i, j \in 1..N : i < j => q[i] < q[j]
El(i) == IF i <= N THEN Srt[i] ELSE 0
Inv == /\ acc[1] = S2 + N * N
       /\ acc[2] = S2 + N * N
       /\ acc[3] = El(1) - El(2) + El(3) - El(4)
       /\ acc[4] = 100 - S1
       /\ acc[5] = Srt
       /\ Len(acc[6]) = N + 1 /\ acc[6][1] = "end" /\ \A i \in 1..N : acc[6][i + 1] = Srt[N + 1 - i]
       /\ acc[7] = (1 + In(1)) * (1 + 2 * In(2)) * (1 + 3 * In(3)) * (1 + 4 * In(4))
       /\ acc[8] = N
       /\ Len(acc[9]) = 2 * N + 1 /\ acc[9][2 * N + 1] = "a"
       /\ \A i \in 1..N : acc[9][2 * i - 1] = "b" /\ acc[9][2 * i] = Srt[i]
       /\ acc[10] = (IF N = 0 THEN 0 ELSE 2 ^ (N - 1)) * (S2 + N * N)
       /\ acc[11] = IF prev = {1} THEN 1 + N ELSE S2 + N * N + 1 + N
       /\ acc[12] = (N * (N + 1)) \div 2
       /\ acc[13] = S1
       /\ acc[14] = 2 ^ N
       /\ acc[15] = (N * (N + 1) * (2 * N + 1)) \div 6 + N * N
       /\ acc[16] = S1
       /\ nxt = (IF 1 \in s THEN 1 ELSE 0) + (IF 2 \in s THEN 2 ELSE 0)
                + (IF 3 \in s THEN 3 ELSE 0) + (IF 4 \in s THEN 4 ELSE 0)
\* the same operators in an invariant
Here == /\ Count(s) = Cardinality(s)
        /\ Sum(sq, s) = SumL(sq, s)
        /\ Alt(s) + AltL(s) + Sum([i \in s |-> i], s) = 100 + Alt(s)
        /\ \A i \in 1..Count(s) : Up(s)[i] = Down(s)[Count(s) + 2 - i] /\ Pad(0, s, i)[2 * i] = Up(s)[i]
        /\ \A i \in 1..Count(s) - 1 : Up(s)[i] < Up(s)[i + 1]
====
