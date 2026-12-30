---
name: go-stack
description: Design, implement or review native Go applications, package boundaries and standard-library solutions.
---

# Go stack

Inspect project instructions, `go.mod`, any active `go.work`, the supported Go
version and the command's target platforms. Follow existing public contracts.

- Start with one native `package main`, the standard library and no frameworks.
  Add a dependency only when indispensable: name the missing capability, explain
  why project code and the standard library cannot provide it, and account for
  transitive dependencies and binary size. Don't replace a necessary maintained
  implementation with a risky hand-written substitute.
- Keep `main` responsible for wiring and exit status. Put testable behavior behind
  functions with explicit inputs and results. Define small interfaces where callers
  need them; avoid global mutable clients and registries.
- Give mutable slices and maps clear owners. A subslice shares storage and may
  retain the entire buffer. Copy before retaining reused input or transferring it
  to an independent writer. Check the module's language version for loop capture.
- For [errors and cleanup](references/errors.md) or [concurrency](references/concurrency.md),
  follow the relevant contract through callers and shutdown paths.

Use `tdd-go` for changes and `go-review` for review. For releases use `go-build`
and [verification](../../docs/verification.md): minimize one self-contained native
executable per target and try in-memory decompression at launch, without sidecars.
