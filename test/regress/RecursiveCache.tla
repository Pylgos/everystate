---- MODULE RecursiveCache ----
(* A step that depends on the state only through a recursive operator and the function handed to it:  *)
(* the step cache must note every cell the recursion reads, and nothing else.                         *)
EXTENDS Naturals, FiniteSets
VARIABLES grid, flips

Pos == (1..3) \X (1..3)

RECURSIVE Sum(_, _)
Sum(f, S) == IF S = {} THEN 0
                       ELSE LET x == CHOOSE x \in S : TRUE
                            IN  f[x] + Sum(f, S \ {x})

live[<<x, y>> \in (0..4) \X (0..4)] == IF x \in 1..3 /\ y \in 1..3 /\ grid[<<x, y>>] THEN 1 ELSE 0

Nbrs(p) == LET d == {v \in {0, 1, 2} \X {0, 1, 2} : v /= <<1, 1>>}
           IN  {<<p[1] + v[1] - 1, p[2] + v[2] - 1>> : v \in d}

\* a cell with at most one live neighbour changes
Init == grid = [p \in Pos |-> FALSE] /\ flips = 0
Next == \E p \in Pos : /\ Sum(live, Nbrs(p)) <= 1
                       /\ grid' = [grid EXCEPT ![p] = ~@]
                       /\ flips' = (flips + 1) % 2

Inv == \A p \in Pos : Sum(live, Nbrs(p)) = Cardinality({q \in Nbrs(p) \cap Pos : grid[q]})
====
