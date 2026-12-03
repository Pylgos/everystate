---
"everystate": patch
---

The `CBOR` module works: `ToCBOR`, `FromCBOR`, `CBORSerialize` and `CBORDeserialize` give the bytes and the values of TLC's implementation, and its error messages for input it refuses (116 of the 119 assumptions of the CommunityModules test pass; the other three need sets of incomparable values or half a UTF-16 character). `GraphViz!DotDiGraph` returns the DOT text instead of `TRUE`: nodes are named by TLC's fingerprints, for the polynomial given with `-fp N` (TLC draws one at random without it; everystate uses polynomial 0, and the banner now names the polynomial instead of always saying `fp 0`). `SVG!NodesOfDirectedMultiGraph`, which TLC computes with a graph layout library, is now an error that says so instead of "Attempted to enumerate the non-enumerable set Int".
