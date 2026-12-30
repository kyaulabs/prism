---
description: Verify Rust workspace changes, tests, native builds and release artifacts within the requested scope.
argument-hint: "[scope: crate, target, path, change range or description]"
---

Check Rust scope: $ARGUMENTS

Treat scope as a description, not shell code. Default to current changes; honor
an explicit whole-project request. Load `rust-review` and follow its verification
guide. Identify affected crates, dependents, targets, features and profiles. Check
formatting without writing, Clippy, linking, selected tests and relevant ownership
and error paths. For releases check dependencies, one portable, reproducible
executable and evidence of in-memory decompression. Compare size, cold start and
memory against the previous release.

Report commands, versions, executed, ignored and filtered tests, findings and gaps.
Continue independent checks. Do not edit sources, update locks, repack deliverables
or perform Git or remote operations on a check-only request.
