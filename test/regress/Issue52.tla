---------------------------- MODULE Issue52 ----------------------------
(* GraphViz!DotDiGraph names a node by TLC's fingerprint of its value, which depends on the polynomial  *)
(* TLC draws at random unless it is given one: these are the strings of TLC with -fp 0, the polynomial  *)
(* everystate uses when it is given none.  The value is in a variable too, so that every evaluator       *)
(* computes it.                                                                                         *)
EXTENDS Naturals, Sequences, FiniteSets, TLC, GraphViz
ASSUME DotDiGraph([node |-> {1,2,3}, edge |-> {<<1,2,1>>, <<2,3,2>>, <<2,1,3>>}], LAMBDA v : v, LAMBDA e: e[3])
         = "digraph MyGraph {-686636423115914061[label=1];-7115858903467826205[label=2];-4900539538744082733[label=3];-686636423115914061->-7115858903467826205[label=1];-7115858903467826205->-686636423115914061[label=3];-7115858903467826205->-4900539538744082733[label=2];}"
ASSUME DotDiGraph([node |-> {}, edge |-> {}], LAMBDA v : v, LAMBDA e: e)
         = "digraph MyGraph {}"
ASSUME DotDiGraph([node |-> {"n1", "n2", "héllo ✓", ""}, edge |-> {<<"n1", "n2">>, <<"n2", "n1">>, <<"", "héllo ✓">>}], LAMBDA v : v, LAMBDA e: e[1] \o "->" \o e[2])
         = "digraph MyGraph {7627586687195113521[label=\"n1\"];2791724260411201298[label=\"n2\"];-2371282809316273225[label=\"héllo ✓\"];3255056895170749105[label=\"\"];7627586687195113521->2791724260411201298[label=\"n1->n2\"];2791724260411201298->7627586687195113521[label=\"n2->n1\"];3255056895170749105->-2371282809316273225[label=\"->héllo ✓\"];}"
ASSUME DotDiGraph([node |-> {"a\"b", "c\\d"}, edge |-> {<<"a\"b", "c\\d">>}], LAMBDA v : <<v, "x\ny">>, LAMBDA e: [w |-> e[1]])
         = "digraph MyGraph {1077412040947812068[label=<<\"a\\\"b\", \"x\\ny\">>];3046312439335267583[label=<<\"c\\\\d\", \"x\\ny\">>];1077412040947812068->3046312439335267583[label=[w |-> \"a\\\"b\"]];}"
ASSUME DotDiGraph([node |-> BOOLEAN, edge |-> {<<TRUE, FALSE>>, <<FALSE, FALSE>>}], LAMBDA v : ~v, LAMBDA e: e[1] /\ e[2])
         = "digraph MyGraph {-2804987920503738510[label=TRUE];7428136956887566935[label=FALSE];-2804987920503738510->-2804987920503738510[label=FALSE];7428136956887566935->-2804987920503738510[label=FALSE];}"
ASSUME DotDiGraph([node |-> 1..4, edge |-> {<<x, x + 1>> : x \in 1..3}], LAMBDA v : v * v, LAMBDA e: <<"e", e[2]>>)
         = "digraph MyGraph {-686636423115914061[label=1];-7115858903467826205[label=4];-4900539538744082733[label=9];5454012627852832067[label=16];-686636423115914061->-7115858903467826205[label=<<\"e\", 2>>];-7115858903467826205->-4900539538744082733[label=<<\"e\", 3>>];-4900539538744082733->5454012627852832067[label=<<\"e\", 4>>];}"
ASSUME DotDiGraph([node |-> {<<>>, <<1>>, <<1, 2>>, <<3, 1, 2>>}, edge |-> {<< <<>>, <<1>> >>, << <<1, 2>>, <<3, 1, 2>> >>}], LAMBDA v : Len(v), LAMBDA e: e)
         = "digraph MyGraph {4654667354942712764[label=0];6481851652007346054[label=1];-6442905909194666038[label=2];5607870263664210365[label=3];4654667354942712764->6481851652007346054[label=<<<<>>, <<1>>>>];-6442905909194666038->5607870263664210365[label=<<<<1, 2>>, <<3, 1, 2>>>>];}"
ASSUME DotDiGraph([node |-> {[id |-> 1, name |-> "x"], [id |-> 2, name |-> "y"]}, edge |-> {<<[id |-> 1, name |-> "x"], [id |-> 2, name |-> "y"], "lbl">>}], LAMBDA v : v.name, LAMBDA e: e[3])
         = "digraph MyGraph {3602670665532189456[label=\"x\"];-8645339182555212019[label=\"y\"];3602670665532189456->-8645339182555212019[label=\"lbl\"];}"
ASSUME DotDiGraph([node |-> {{}, {1}, {1,2}, {7, 3}}, edge |-> {<<{}, {1}>>, <<{1,2}, {3, 7}>>}], LAMBDA v : Cardinality(v), LAMBDA e: e[1] \cup e[2])
         = "digraph MyGraph {702527199751068234[label=0];6687001627285171305[label=1];-5723787095171053205[label=2];-2063390823633688121[label=2];702527199751068234->6687001627285171305[label={1}];-5723787095171053205->-2063390823633688121[label={1, 2, 3, 7}];}"
ASSUME DotDiGraph([node |-> {SUBSET {1,2}, {{1}, {2}}, {{x} : x \in 1..3}}, edge |-> {<<SUBSET {1,2}, {{}, {1}, {2}, {1,2}}>>}], LAMBDA v : Cardinality(v), LAMBDA e: e[1] = e[2])
         = "digraph MyGraph {-6729658336452457664[label=2];-2496625829486873391[label=3];7543282137776424540[label=4];7543282137776424540->7543282137776424540[label=TRUE];}"
ASSUME DotDiGraph([node |-> SUBSET {1,2}, edge |-> {<<{}, {1}>>, <<{1}, {1,2}>>}], LAMBDA v : v, LAMBDA e: e)
         = "digraph MyGraph {702527199751068234[label={}];6687001627285171305[label={1}];4002283090341890873[label={2}];-5723787095171053205[label={1, 2}];702527199751068234->6687001627285171305[label=<<{}, {1}>>];6687001627285171305->-5723787095171053205[label=<<{1}, {1, 2}>>];}"
ASSUME DotDiGraph([node |-> {1,2}, edge |-> {1,2} \X {1,2}], LAMBDA v : <<"n", v>>, LAMBDA e: e[1] * 10 + e[2])
         = "digraph MyGraph {-686636423115914061[label=<<\"n\", 1>>];-7115858903467826205[label=<<\"n\", 2>>];-686636423115914061->-686636423115914061[label=11];-686636423115914061->-7115858903467826205[label=12];-7115858903467826205->-686636423115914061[label=21];-7115858903467826205->-7115858903467826205[label=22];}"
ASSUME DotDiGraph([node |-> {1,2}, edge |-> {[i \in 1..2 |-> i]}], LAMBDA v : v, LAMBDA e: e)
         = "digraph MyGraph {-686636423115914061[label=1];-7115858903467826205[label=2];-686636423115914061->-7115858903467826205[label=<<1, 2>>];}"
ASSUME DotDiGraph([node |-> {[id |-> <<1, {2, 3}>>, m |-> (5 :> "five")], [id |-> <<2, {}>>, m |-> (6 :> "six")]}, edge |-> {<<[id |-> <<1, {2, 3}>>, m |-> (5 :> "five")], [id |-> <<2, {}>>, m |-> (6 :> "six")]>>}], LAMBDA v : v.id, LAMBDA e: e[1].m)
         = "digraph MyGraph {-4242719935975160078[label=<<1, {2, 3}>>];-2281921880143814968[label=<<2, {}>>];-4242719935975160078->-2281921880143814968[label=(5 :> \"five\")];}"
ASSUME LET VL(n) == <<"node", n>> EL(e) == e[1] + e[2] IN DotDiGraph([node |-> {1, 2}, edge |-> {<<1, 2>>}], VL, EL)
         = "digraph MyGraph {-686636423115914061[label=<<\"node\", 1>>];-7115858903467826205[label=<<\"node\", 2>>];-686636423115914061->-7115858903467826205[label=3];}"
ASSUME DotDiGraph([node |-> {[x \in {"p", "q"} |-> 1], [p |-> 2, q |-> 2]}, edge |-> {}], LAMBDA v : v.p, LAMBDA e: e)
         = "digraph MyGraph {-5680117963828208311[label=1];4000617513701379505[label=2];}"
ASSUME DotDiGraph([node |-> {{"yq", "zq"}, {"zq"}}, edge |-> {<<{"zq"}, {"zq", "yq"}>>}], LAMBDA v : v, LAMBDA e: e)
         = "digraph MyGraph {-4483609487225486659[label={\"zq\"}];-3810698884397753901[label={\"yq\", \"zq\"}];-4483609487225486659->-3810698884397753901[label=<<{\"zq\"}, {\"yq\", \"zq\"}>>];}"

VARIABLES n, dot
Ring(k) == [node |-> 0..k, edge |-> {<<i, (i + 1) % (k + 1)>> : i \in 0..k}]
Dot(k) == DotDiGraph(Ring(k), LAMBDA v : <<"n", v>>, LAMBDA e : e[2] - e[1])
Init == n = 0 /\ dot = Dot(0)
Next == n < 3 /\ n' = n + 1 /\ dot' = Dot(n')
Inv == n = 2 => dot = "digraph MyGraph {-3406341414084290173[label=<<\"n\", 0>>];-686636423115914061[label=<<\"n\", 1>>];-7115858903467826205[label=<<\"n\", 2>>];-3406341414084290173->-686636423115914061[label=1];-686636423115914061->-7115858903467826205[label=1];-7115858903467826205->-3406341414084290173[label=-2];}"
=============================================================================
