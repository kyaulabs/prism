---
name: tdd-go
description: Test Go behavior changes and regressions with the testing package, focused go test runs and configuration-specific checks.
---

# Go behavior tests

Use Red → Green → Refactor, with Core `tdd` when available.

1. Choose one public behavior. Use `testing` and a focused `_test.go` test. Prefer
   real readers, writers and `t.TempDir()` over mocks of internal functions.
2. Run `go test -count=1 -v -run '^TestName$' ./path` with the real name and
   package. Confirm the intended case ran and failed for the expected reason.
   A bad import, skipped case or empty match is not Red.
3. Make the smallest fix, repeat that run and refactor while green. Use named
   subtests for boundary cases. Don't mutate shared environment or working
   directory in parallel tests. Synchronize goroutines rather than sleeping.
4. Broaden to affected packages and consumers. Exercise relevant build tags,
   error paths and cancellation. Use a separate supported race run for shared
   state. For a CLI, test the built artifact's output and status, not `go run`'s.

Follow [verification](../../docs/verification.md) for commands, skipped tests and
release checks. Report what ran, including the failing and passing cases.
