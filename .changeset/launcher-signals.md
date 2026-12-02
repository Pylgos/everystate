---
"everystate": patch
---

Stopping the `everystate` command from npm stops the check. The launcher ran the native checker in a way that kept it from seeing signals, so `kill`, `timeout` or a cancelled CI job ended the launcher and left the checker running at full CPU. SIGINT, SIGTERM and SIGHUP are now passed on, and the launcher ends with the status the checker ended with.
