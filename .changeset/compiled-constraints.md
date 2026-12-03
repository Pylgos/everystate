---
"everystate": patch
---

Models with a `CONSTRAINT` check faster: a state constraint is now compiled before the search, as actions and invariants are, instead of being interpreted for every generated state. MCCheckpointCoordinationFailure: 6.2 s to 5.3 s; MCLamportMutex (724,274 states): 8.6 s to 8.2 s; a bounded queue model runs 6 % fewer instructions (one worker). A constraint that prints, reads `TLCGet` or cannot be evaluated in some state behaves as before. Results are unchanged.
