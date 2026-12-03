---- MODULE BExt ----
EXTENDS Naturals
VARIABLE x
Ext == \/ x = 5 /\ x' = 6
       \/ x = 6 /\ x' = 0
====
