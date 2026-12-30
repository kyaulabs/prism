---
name: rust-review
description: Review Rust changes for API and feature compatibility, ownership, failure behavior, dependency scope and native releases.
---

# Review Rust changes

Map changes to workspace members, dependents, public traits, target-specific code,
features and generated inputs. Check minimum toolchain compatibility, default
features and changes to build scripts or proc macros. Review [ownership](../rust-stack/references/ownership.md),
unsafe invariants, lock scope, worker shutdown, [error paths](../rust-stack/references/errors.md)
and differences between debug and release behavior. Check byte boundaries before
slicing UTF-8 and sizes before allocating or converting.

Use [verification](../../docs/verification.md) for native checks. Flag frameworks,
unnecessary crates and hidden runtime files. For releases check the one executable,
size comparisons and in-memory decompression on target. A green Clippy run does
not establish soundness, absence of deadlocks or release behavior.

Report concrete findings with location, failure scenario and consequence, plus
commands, versions, scope and missing evidence. A review does not authorize edits.
Use `tdd-rust` for authorized fixes and `/check-rust` for scoped checks.
