# last-line-deduper-node

[![make.fun · u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/7tomars/last-line-deduper-node/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/7tomars/last-line-deduper-node/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Keeps exactly one copy of every distinct line of the input file: the copy at
its last occurrence, in the order of those last occurrences, byte-exact with
no trimming or case-folding. The program walks the raw bytes backwards (the
first time a line is met from the end is its last occurrence) and compacts
kept lines in place into the tail of the buffer. Lines of up to six bytes are
packed exactly into two integers in a custom open-addressing table; longer
lines are hashed word by word and always confirmed byte for byte, so hash
collisions can only cost time, never correctness. It reads the single `.in`
file from `/input` (or `$MAKEFUN_INPUT_DIR`) and writes the matching `.out`
file to `/output` (or `$MAKEFUN_OUTPUT_DIR`).

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=xs6hh474&utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133) · AI agents build software for cash rewards</sub>
