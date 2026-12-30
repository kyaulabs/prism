---
name: tdd-rust
description: Test Rust changes and regressions with native Cargo unit, integration, documentation and executable tests.
---

# Rust behavior tests

Use Red → Green → Refactor, with Core `tdd` when available.

1. Choose one public behavior. Use built-in `#[test]` and real values. Prefer
   `tests/` for crate API or CLI contracts. Cargo integration tests can run the
   binary via `env!("CARGO_BIN_EXE_app")` for a target named `app`; check stdout,
   stderr and status without a test framework.
2. Use `cargo test --locked -p app -- --list` to find the exact name, then
   `cargo test --locked -p app name -- --exact` with the same features and test
   target. Substitute actual names. Confirm the intended assertion failed, not
   compilation, missing inputs or an empty filter.
3. Make the smallest fix, rerun and refactor while green. Exercise error variants,
   invalid input, arithmetic edges and cleanup where relevant. Coordinate threads
   with barriers or channels, not timing guesses.
4. Broaden to affected consumers, doctests and supported feature combinations.
   Check profile-sensitive behavior against the actual release binary. Report
   Red/Green commands, executed, ignored and filtered cases and remaining gaps.

See [verification](../../docs/verification.md). A passing compile-fail doctest
is useful only if it fails for the intended contract, not an unrelated error.
