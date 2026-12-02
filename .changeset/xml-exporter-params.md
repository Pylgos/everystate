---
"everystate": patch
---

`everystate java ... tla2sany.xml.XMLExporter` lists the parameters of an operator, as SANY's exporter does: a `FormalParamNode` entry for each parameter with its name and arity, and a `<params>` list in the operator's entry that marks each one Leibniz or not. A tool reading the export can now tell a plain parameter from an operator parameter; before it saw only how many there are.
