---- MODULE P ----
EXTENDS Naturals, TLC, FiniteSets
CONSTANTS Procs
VARIABLES pc, n
vars == <<pc, n>>
Init == /\ pc = [p \in Procs |-> "a"]
        /\ n \in {0, 1}
a(self) == /\ pc[self] = "a"
           /\ pc' = [pc EXCEPT ![self] = "b"]
           /\ n' = n
b(self) == /\ pc[self] = "b"
           /\ IF n < 3 THEN n' = n + 1 ELSE n' = n
           /\ pc' = [pc EXCEPT ![self] = "c"]
c(self) == /\ pc[self] = "c"
           /\ \/ pc' = [pc EXCEPT ![self] = "a"] /\ UNCHANGED n
              \/ pc' = [pc EXCEPT ![self] = "Done"] /\ n' = 0
proc(self) == a(self) \/ b(self) \/ c(self)
Terminating == /\ \A self \in Procs: pc[self] = "Done"
               /\ UNCHANGED vars
Next == (\E self \in Procs: proc(self))
           \/ Terminating
Spec == Init /\ [][Next]_vars
SomeLeft == \E p \in Procs : pc[p] # "Done"
Sym == Permutations(Procs)
View == pc
Small == n < 2
====
