---- MODULE Recursive ----
(* Recursive operators and the functions passed to them, as the compiled evaluator runs them: every   *)
(* value is kept in the state, so that a wrong one changes the number of states, and compared with    *)
(* the same value computed without recursion.                                                         *)
EXTENDS Naturals, FiniteSets, Sequences
VARIABLES n, grid, acc, nxt

Pos == (1..2) \X (1..2)

\* over a set, with a function handed down unchanged
RECURSIVE Sum(_, _)
Sum(f, S) == IF S = {} THEN 0
                       ELSE LET x == CHOOSE x \in S : TRUE
                            IN  f[x] + Sum(f, S \ {x})

\* functions of the state defined at the top level: a tuple pattern, two bounds
live[<<x, y>> \in (0..3) \X (0..3)] == IF x \in 1..2 /\ y \in 1..2 /\ grid[<<x, y>>] THEN 1 ELSE 0
dist[x \in 0..3, y \in 0..3] == IF x < y THEN y - x ELSE x - y + n
\* constant functions: enumerated once, and one that never is
sq[i \in 0..5] == i * i
fact[i \in Nat] == IF i = 0 THEN 1 ELSE i * fact[i - 1]

\* (the LET is a constant: evaluated once)
Nbrs(p) == LET d == {v \in {0, 1, 2} \X {0, 1, 2} : v /= <<1, 1>>}
           IN  {<<p[1] + v[1] - 1, p[2] + v[2] - 1>> : v \in d}

RECURSIVE Even(_), Odd(_)
Even(k) == IF k = 0 THEN TRUE ELSE Odd(k - 1)
Odd(k) == IF k = 0 THEN FALSE ELSE Even(k - 1)

\* an argument that is not used is not evaluated
RECURSIVE Skip(_, _)
Skip(k, unused) == IF k = 0 THEN 0 ELSE 1 + Skip(k - 1, unused)

\* a parameter used as a function and as a value, in both orders
Both(f, x) == f[x] + Cardinality(DOMAIN f)
Htob(f, x) == Cardinality(DOMAIN f) + f[x]

\* SUBSET and UNION are left to the tree-walker, inside the recursion
RECURSIVE Subs(_, _)
Subs(S, k) == IF k = 0 THEN Cardinality(SUBSET S)
                       ELSE Subs(S \cup {k}, k - 1) + Cardinality(UNION {S, {k}})

\* through a sequence, with a string argument and one that is passed on changed
RECURSIVE Count(_, _, _)
Count(s, what, k) == IF s = <<>> THEN k
                     ELSE Count(Tail(s), what, IF Head(s) = what THEN k + 1 ELSE k)

Values == <<Sum(live, Nbrs(<<1, 1>>)), Sum(live, Pos), dist[n, 2], sq[n], fact[n], Even(n),
            Skip(n, CHOOSE i \in {} : TRUE), Both(live, <<1, 1>>), Htob(sq, n), Both(dist, <<n, 1>>),
            Subs({}, n), Count(<<"a", "b", "a">>, "a", n), Sum(sq, 0..n)>>

Init == /\ n = 0
        /\ grid = [p \in Pos |-> FALSE]
        /\ acc = Values
        /\ nxt = 0
Next == /\ n < 3
        /\ n' = n + 1
        /\ \E p \in Pos : grid' = [grid EXCEPT ![p] = ~@]
        /\ acc' = Values
        \* an argument that depends on the next state
        /\ nxt' = Sum([p \in Pos |-> IF grid'[p] THEN 1 ELSE 0], Pos)
Spec == Init /\ [][Next]_<<n, grid, acc, nxt>>

Alive == Cardinality({p \in Pos : grid[p]})
Inv == /\ Values[1] = Cardinality({p \in Nbrs(<<1, 1>>) \cap Pos : grid[p]})
       /\ Values[2] = Alive
       /\ Values[3] = IF n < 2 THEN 2 - n ELSE 2 * n - 2
       /\ Values[4] = n * n
       /\ Values[5] = IF n = 0 THEN 1 ELSE IF n = 3 THEN 6 ELSE n
       /\ Values[6] = (n % 2 = 0)
       /\ Values[7] = n
       /\ Values[8] = 16 + (IF grid[<<1, 1>>] THEN 1 ELSE 0)
       /\ Values[9] = 6 + n * n
       /\ Values[10] = 16 + (IF n < 1 THEN 1 ELSE 2 * n - 1)
       /\ Values[11] > 0
       /\ Values[12] = n + 2
       /\ Values[13] = (n * (n + 1) * (2 * n + 1)) \div 6
       /\ nxt = Alive
====
