---
"everystate": patch
---

`-json` names the violated temporal property in every case. With several PROPERTY entries, or one that is a conjunction or a `\A`, a liveness violation had no `name`. It now has the name TLC reports: every temporal property of the configuration is evaluated on the counterexample, and the first one it violates is named, as the configuration names it. `conform` names the unchecked temporal properties the same way.
