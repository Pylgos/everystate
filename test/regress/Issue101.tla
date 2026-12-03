---- MODULE Issue101 ----
(* Processes that share a semaphore, with the fairness conditions written in the ways that the check
   of temporal properties tells apart (issue 101): of actions of the next-state relation, one by one,
   quantified, as a disjunction, under a LET, of Next as a whole, with a tuple of some variables;
   and of an action that is not part of Next, which only an evaluation on states decides. `ghost` is
   left out by the VIEW, so that a step need not lead to the state kept for its fingerprint. *)
EXTENDS Naturals, FiniteSets
CONSTANTS N
VARIABLES pc, sem, ghost
vars == <<pc, sem, ghost>>
P == 1..N
Init == pc = [p \in P |-> "idle"] /\ sem = 1 /\ ghost = 0
Try(p) == pc[p] = "idle" /\ pc' = [pc EXCEPT ![p] = "wait"] /\ UNCHANGED sem /\ ghost' = p
Enter(p) == pc[p] = "wait" /\ sem = 1 /\ sem' = 0 /\ pc' = [pc EXCEPT ![p] = "crit"] /\ ghost' = p
Exit(p) == pc[p] = "crit" /\ sem' = 1 /\ pc' = [pc EXCEPT ![p] = "idle"] /\ ghost' = p
Idle(p) == pc[p] = "idle" /\ UNCHANGED vars
Proc(p) == Try(p) \/ Enter(p) \/ Exit(p) \/ Idle(p)
Next == \E p \in P : Proc(p)
Spec == Init /\ [][Next]_vars
PerProc == Spec /\ \A p \in P : WF_vars(Proc(p))
PerAction == Spec /\ \A p \in P : WF_vars(Try(p)) /\ WF_vars(Enter(p)) /\ WF_vars(Exit(p))
Strong == Spec /\ \A p \in P : WF_vars(Try(p)) /\ SF_vars(Enter(p)) /\ WF_vars(Exit(p))
Whole == Spec /\ WF_vars(Next)
Mixed == Spec /\ WF_vars(\E p \in P : Enter(p) \/ Exit(p)) /\ \A p \in P : WF_<<pc>>(Try(p))
Let == Spec /\ \A p \in P : LET A == Enter(p) IN SF_<<sem, pc>>(A) /\ WF_vars(Exit(p) \/ Try(p))
Other == Spec /\ WF_vars(sem = 1 /\ sem' = 0 /\ UNCHANGED <<pc, ghost>>) /\ \A p \in P : WF_vars(Proc(p))
Live == \A p \in P : (pc[p] = "wait") ~> (pc[p] = "crit")
Some == <>(\E p \in P : pc[p] = "crit")
Often == []<>(sem = 0)
Settles == <>[](sem = 1)
Enters == []<><<\E p \in P : Enter(p)>>_vars
Mutex == Cardinality({p \in P : pc[p] = "crit"}) <= 1
V == <<pc, sem>>
Few == ghost < N
====
