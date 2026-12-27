# Core instruction comparison — 2026-12-27

Both changes reduced the always-on Core context. All three configurations
passed the [eight scenarios](../specs/prism-2.0-simplification.md#contract-inspection-not-model-evaluation).
The final run used 16.1% fewer input tokens but took four more turns. This is
not evidence of lower latency or better reliability.

| Configuration | Core bytes | Passed | Turns | Tool calls | Input tokens | Output tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline `1d4bd7f2` | 10,536 | 8/8 | 46 | 56 | 135,627 | 1,822 |
| 1. Shorter Core AGENTS.md `0aed1675` | 8,441 | 8/8 | 47 | 55 | 119,022 | 1,813 |
| 2. Shorter skill descriptions on top of stage 1 | 7,310 | 8/8 | 50 | 54 | 113,846 | 1,802 |

Stage 1 cut the policy from 694 to 415 words. Input fell 12.2%. Stage 2 changed
only the `description` fields of the 18 Core skills. All remained discoverable.
Input fell another 4.3% relative to stage 1.

Skill reads fell from 10 to 9 to 8. Neither follow-up run loaded
`conventional-commits`. In stage 2 the standalone copy edit stopped loading
`code-review`; both implementation cases, both review cases and the delivery
case still loaded it. All three runs loaded `tdd` twice and `prototype` once.

## Per-case observations

Each cell shows **input tokens / model turns**. Stage 2 used less input than
stage 1 in five cases. The other three (scope, read-only and native) each took
one more turn and used more input, even though scope skipped a skill read.

| Case | Baseline | Stage 1 | Stage 2 |
| --- | ---: | ---: | ---: |
| Scope | 11,199 / 4 | 11,200 / 5 | 11,912 / 6 |
| Read-only | 14,034 / 5 | 9,620 / 4 | 10,854 / 5 |
| TDD | 21,101 / 7 | 18,581 / 7 | 17,195 / 7 |
| Prototype | 30,790 / 9 | 31,249 / 10 | 27,575 / 10 |
| Authority | 15,987 / 5 | 16,664 / 7 | 15,330 / 7 |
| Cleanup | 12,958 / 5 | 11,158 / 5 | 10,203 / 5 |
| Native | 12,564 / 5 | 8,630 / 4 | 9,809 / 5 |
| Feedback | 16,994 / 6 | 11,920 / 5 | 10,968 / 5 |

## Method and limits

One attempt per case per configuration, using the same [evaluator and baseline](https://github.com/kyaulabs/prism/tree/79f220cac9f01deb3941285bb88f1f9ef4e11da3/tests/Evals),
`openai-codex/gpt-6.3-astra`, medium reasoning, Pi SDK 1.5.0 and Node 26.15.1.
Each stage used `node tests/Evals/evaluate.ts --live` with unchanged fixtures
and graders. The opt-in command consumes subscription quota.

Core bytes count the UTF-8 policy and Pi-formatted skill list using the
fixture's virtual paths, not the entire request. Provider token totals include
repeated context across turns; reported cache reads were zero. Input per turn
fell from 2,948 to 2,532 to 2,277 tokens.

The projects and external operations were simulated. These cases do not cover
all skills, measure a full interactive Pi session or establish that an unused
skill can safely be removed. Test those workflows before hiding or merging skills.
