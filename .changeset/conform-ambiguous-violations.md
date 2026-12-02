---
"everystate": patch
---

`everystate conform` no longer passes a trace whose every matching behaviour has a violation when the violations differ or are settled by a later line: an invariant violated in one of the spec states consistent with a line is now carried along, so the run is reported (exit status 12, with the line of the violating state) once the trace rules the other states out, and likewise when the remaining behaviours violate a property (exit status 13). Such runs used to conform with a note.
