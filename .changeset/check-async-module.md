---
"everystate": patch
---

`checkAsync` hands its worker thread the compiled WebAssembly module instead of letting every worker compile its own, and so uses the module given to `init()`. A process that calls it many times no longer keeps growing: over 10,000 calls on a small specification resident memory levels off at 113 MB after 4,000 calls, where it was 145 MB and still rising, and a call takes 61 ms instead of 110 ms. `check` already ran every call in a new instance: 2,000 checks in one process stay under 105 MB in Node 22 and 71 MB in Bun, and a check does not depend on the checks before it; both are now tested. The Rust crate remains one check per process, as the command is, which the README and ARCHITECTURE.md now say.
