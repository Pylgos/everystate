---- MODULE Abc ----
EXTENDS Naturals
VARIABLES x, s
AbcAct == \/ x = 27 /\ x' = 28 /\ UNCHANGED s
          \/ x = 34 /\ x' = 0 /\ UNCHANGED s
====
