---
description: Verify Go packages, tests, native builds and release artifacts within the requested scope.
argument-hint: "[scope: package, path, change range or description]"
---

Check Go scope: $ARGUMENTS

Treat scope as a description, not shell code. Default to current changes; honor
an explicit whole-project request. Load `go-review` and follow its verification
guide. Identify affected modules, consumers, build tags and platforms. Check
formatting without writing, vet, build, run the selected tests and review relevant
race and error paths. For releases check dependencies, one portable, reproducible
executable and evidence of in-memory decompression. Compare size, cold start and
memory against the previous release.

Report commands, versions, executed and skipped tests, findings and gaps. Continue
independent checks. Do not edit sources, update modules, repack deliverables or
perform Git or remote operations on a check-only request.
