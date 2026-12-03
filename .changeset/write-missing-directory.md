---
"everystate": patch
---

`IOSerialize`, `Serialize`, `CSVWrite` and `CSVWriteRecord` no longer create the directory of the file they write: as in TLC, writing into a directory that does not exist is an error (`d/a.bin (No such file or directory)`, and for `Serialize` a result with `exitValue` 1 and `java.nio.file.NoSuchFileException: d/a.txt`). `JsonSerialize`, `ndJsonSerialize` and `CBORSerialize` still create it, as TLC does. The errors of `IOSerialize` and the CSV writers are worded as TLC words them.
