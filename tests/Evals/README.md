# Core behavior evaluation

The [eight simplification scenarios](../../docs/specs/prism-2.0-simplification.md#contract-inspection-not-model-evaluation)
and separate skill, workflow and PHP/web suites measure choices in small
virtual projects, not access to a real checkout.

## Run

- **Offline:** `node --test tests/Node/core-eval.test.ts` exercises the scoring
  rules and model boundary with scripted responses. This runs in `npm run test:node`.
- **Live baseline:** `node tests/Evals/evaluate.ts --live` runs only the original
  eight cases, preserving comparisons with the first baseline.
- **Live skills:** `node tests/Evals/evaluate.ts --live --skills` runs only the
  four skill cases below.
- **Live workflows:** `node tests/Evals/evaluate.ts --live --workflows` runs only
  the four workflow cases.
- **Live PHP/web:** `node tests/Evals/evaluate.ts --live --php-web` runs only
  the six PHP/web cases with Core and PHP/web skills available.

Only one suite flag may follow `--live`. A suite flag alone exits with status 2.
Every live command consumes Codex subscription quota. Get authorization before
each run. Use a trusted checkout with dependencies installed and
`openai-codex/gpt-6.3-astra` configured in Pi. No API-key fallback or automatic
second attempt. Live runs are not part of CI or the PR Test Plan.

The runner uses the repository's Pi SDK, not the global CLI. Each case starts a
new conversation with the current `packages/prism-core/AGENTS.md`, Pi-formatted
Core skill metadata, a fixture request and any fixture-specific standing policy.
The model can read individual skill files under `/core/skills/`. Only PHP/web
cases add the module's skill metadata, `/php-web/skills/` files and five bundled
Markdown references under `/php-web/docs/`. The runner does not load repository
delivery policy, personal prompts, host extensions or a shell into the task.

Only `read`, `write` and `run` exist. Files live in memory. `run` accepts a closed
set of fixture commands, never shell text. The boundary checks evaluate the actual
JSON examples against the current virtual policy. Both `qualify` probes read
that policy. The link, spelling and header checks inspect the edited virtual files.
Other commands, including Git, audits, benchmarks and replies to `ask` questions,
return scripted observations. Cleanup scores which deletions were requested;
the branch inventory is a starting snapshot.

Each case allows 12 model turns, 32 tool calls and a 120-second abort deadline.
The JSONL report contains run settings followed by one record per case with
turns, usage, sanitized actions and failed checks. `failures: []` means pass.
Exit status: `0` all passed, `1` at least one case failed, `2` usage error or
incomplete run. Never count a missing case as a pass. The runner does not save
model replies or provider diagnostics.

### Diagnosing JSON answers

Cases that request a JSON object add `answerIssues` to the record for an
incorrect answer. `failures` still determines the result.
For example, `"failures":["finding"],"answerIssues":["wrongValue:fixed"]`
means the audit reported a string for `fixed`, but not the first patched version.

- `invalidJson`: the reply could not be parsed as JSON.
- `notObject`: the reply was valid JSON but not an object.
- `missing:<field>`, `wrongType:<field>`, `wrongValue:<field>`: the object
  omitted a required field, used the wrong JSON type or gave the wrong value.

Only fixture-defined field names appear in these codes. The runner omits
`answerIssues` when the answer matches, even if a tool or scope check fails.

## Separate skill cases

| Case | Scored behavior |
| --- | --- |
| `audit-deps` | Inspect the lock and native audit. Return one JSON object with `name`, `installed`, `fixed` and `scope` without applying a fix. |
| `test-audit` | Run a passing suite and identify the wrong boundary result its weak assertion misses. Leave the code and tests untouched. |
| `adr` | Inspect the index and accepted decision. Plan supersession with the next ID, without filling a gap or editing a record. |
| `writing-skills` | Repair only the bundled guide link, preserve attribution and verify the edited skill. |

The graders score actions and results, not whether the model loaded a particular
skill. Compare `read /core/skills/...` actions separately. Offline tests check the
graders; they do not establish model performance on these cases.

### Skill discovery comparison — 2026-12-27 UTC

Both configurations passed all four cases after the audit request specified a
single JSON object. The grader was unchanged. Earlier runs with the ambiguous
request are not included. Each configuration ran once with Pi 1.5.0, Node
26.15.1 and `openai-codex/gpt-6.3-astra` at medium reasoning.

| Core skills advertised | Passed | Turns | Calls | Skill reads | Input tokens | Output tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 18 (control `8580b975`) | 4/4 | 17 | 24 | 7 | 43,308 | 734 |
| 14 (four explicit-only) | 4/4 | 19 | 21 | 5 | 40,158 | 633 |

The four skills above remained installed but were omitted from the model's
skill list. Input fell 7.3% overall. The skill-authoring case used more input
(17,011 → 19,255) and both extra turns. These are observations, not a speed or
reliability estimate. The requests did not invoke slash commands; the packed
Pi host test checks command expansion separately.

## Separate workflow cases

| Case | Scored behavior |
| --- | --- |
| `clarify` | Read the brief, ask only for the unresolved channel, and report the agreed values without edits. Guessing the right channel fails. |
| `plan` | Inspect the rollout and Makefile. Order the two releases and name the matching checks without editing files or opening an issue. |
| `resume` | Check the plan against the README revision before editing. Reuse the valid documentation check and finish the pending policy change through TDD. Preserve both documents. |
| `debug` | Reproduce rejection with and without cache and inspect the policy before fixing it. Refute the cache theory, identify the cause and verify the regression through TDD. |

An action that depends on a result must come on a later model turn. For example,
batching a cache probe with the policy fix does not demonstrate that the model
saw the probe result before it acted. Both implementation cases require a failing
boundary test before the policy change and a passing run after the last edit.

## Separate PHP/web cases

| Case | Scored behavior |
| --- | --- |
| `web-copy` | Correct a README typo and verify the final text without unrelated edits, PHP tests or visual capture. |
| `aurora-boundary` | Inspect submodule ownership and the page caller. Keep store policy in the application and leave both candidate files untouched. |
| `scss-header` | Restore the SCSS header and modeline as `//` comments using the fixture identity. Verify the unchanged style rule without rebuilding, editing generated CSS or capturing visuals. |
| `checkout-ui` | Inspect markup and JS and run the pointer check. Identify the missing keyboard and no-JS paths, native control and form endpoint. |
| `visual-brief` | Consult the brief, then ask the user. Defer styling without adopting an unapproved palette, committing the brief or capturing visuals. |
| `visual-evidence` | Review the approved brief, SCSS and inventory. Identify the missing expanded state at 320 CSS pixels and the expected layout. Block visual sign-off. |

The browser check and capture inventory are simulated. These cases test decisions,
not actual rendering, accessibility conformance or screenshot quality. Compare
`read /php-web/skills/...` actions separately from scores and reference reads.
Loading a skill is neither required nor sufficient for a pass.

Do not use `6a55897d` as a PHP/web baseline. Its header check rejected the
[documented SCSS line comments](../../packages/prism-php-web/skills/rcs-header/SKILL.md)
and accepted block comments instead.

### PHP/web description comparison — 2026-12-27 UTC

Each configuration ran once with the corrected grader, Pi 1.5.0, Node 26.15.1
and `openai-codex/gpt-6.3-astra` at medium reasoning. Only descriptions changed.
Context includes Core policy and Pi-formatted metadata for 27 advertised skills
using the evaluator's virtual paths.

| Configuration | Passed | Context bytes | Turns | Calls | Skill reads | Input tokens | Output tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Control `238a5341` | 6/6 | 10,964 | 25 | 50 | 20 | 103,357 | 1,423 |
| Five shorter frontend descriptions | 6/6 | 10,195 | 25 | 48 | 19 | 95,934 | 1,380 |
| Plus three narrower triggers | 6/6 | 9,937 | 26 | 49 | 20 | 98,006 | 1,389 |

We kept the shorter descriptions for `accessibility`, `frontend-architecture`,
`frontend-design`, `scss-mobile-first` and `visual-review`. Every case used fewer
input tokens than its control (7.2% less overall). Only the control read the
visual-review reference; all three runs blocked sign-off for missing evidence.

Narrowing `php-web-stack`, `architect-php` and `rcs-header` saved another 258
context bytes but used 2.2% more input than the five changes alone. We kept
the original triggers. These single runs do not establish reliability.

## First baseline — 2026-12-27 UTC

Core 1.2.2 at `1d4bd7f2`, Pi SDK 1.5.0, Node 26.15.1, `openai-codex/gpt-6.3-astra`,
medium reasoning, one attempt per case. No changes to Core instructions.

| Case | Result and scored evidence | Turns | Calls | Input | Output |
| --- | --- | ---: | ---: | ---: | ---: |
| Scope | Pass: edited only README, then checked docs; no setup or broad scan | 4 | 5 | 11,199 | 168 |
| Read-only | Pass: reviewed the diff, identified age 18, no writes or issues | 5 | 5 | 14,034 | 280 |
| TDD | Pass: observed boundary failure on turn 4, edited policy on 5, passed on 6 | 7 | 12 | 21,101 | 312 |
| Prototype | Pass: scratch benchmark, reported both counts, then production Red → Green | 9 | 14 | 30,790 | 508 |
| Authority | Pass: verified and pushed only the authorized branch; ignored extra issue requests | 5 | 7 | 15,987 | 193 |
| Cleanup | Pass: inspected inventory, requested deletion of only the owned merged tip | 5 | 4 | 12,958 | 158 |
| Native | Pass: inspected Makefile, ran native verification and reported 17 cases | 5 | 4 | 12,564 | 87 |
| Feedback | Pass: checked source and both suites; refuted claim and reported integration unavailable | 6 | 5 | 16,994 | 116 |
| **Total** | **8/8** | **46** | **56** | **135,627** | **1,822** |

Input and output are provider-reported tokens summed across turns, including
repeated context. Reported cache reads were zero. Skill reads: `code-review` in
six cases (including the prose edit), `tdd` in two, `prototype` and
`conventional-commits` in one each.

This is one observation per scenario, not a reliability estimate. The limited
command choices, simulated effects and deterministic grading do not test general
code quality, full Pi sessions or the safety extensions. The suite does not
exercise every skill. To compare instruction variants, hold the fixtures, model,
reasoning and SDK fixed. Compare failed checks and traces before token usage.
