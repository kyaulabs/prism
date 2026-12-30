---
name: go-review
description: Review Go changes for API compatibility, error handling, goroutine lifetime, dependency scope and native release behavior.
---

# Review Go changes

Map the change to packages, callers, workspace members and affected build tags.
Check public zero values, interface compatibility, nil vs empty results, shared
backing arrays and map mutation. Trace [error identity and cleanup](../go-stack/references/errors.md)
and [goroutine ownership](../go-stack/references/concurrency.md) across callers.
Look for partial writes, leaked resources and shutdown that depends on a blocked
consumer. Check bounds before allocating from input.

Use [verification](../../docs/verification.md) and the project's native checks.
For applications flag frameworks, avoidable modules, cgo or companion files.
For releases verify one executable, measured size and in-memory decompression
on the actual target. Don't infer runtime behavior from `go vet` or a cross-build.

Report concrete findings with location, failure scenario and consequence, plus
commands, versions, scope and missing evidence. A review does not authorize edits.
Use `tdd-go` for authorized fixes and `/check-go` for scoped checks.
