---
name: go-build
description: Build, size-optimize or diagnose a Go executable, including module resolution, build tags, cgo and release compression.
---

# Build and diagnose Go

1. Identify the module or workspace member, selected `main` package, Go toolchain,
   `GOOS`, `GOARCH`, build tags, vendor mode and `CGO_ENABLED`. Inspect relevant
   `replace` directives and generated inputs before changing dependencies.
2. Reproduce the failing command. Use `go list -deps` with the same configuration
   to distinguish excluded files and missing packages from compiler or linker
   errors. A cgo build also needs the matching C toolchain, headers and libraries.
   Do not fix resolution by silently running `go get`, `go mod tidy` or generators.
3. Build the package, not just `main.go`. Default to pure Go, no frameworks and
   no external modules unless essential. Verify behavior before disabling cgo;
   name resolution and user lookup can change. Check actual runtime dependencies.
4. For application releases follow [verification](../../docs/verification.md).
   Ship only one native executable per target. Compare stripped builds and try
   compression with in-memory startup decompression. Report measured bytes,
   verified behavior and any blocker. Keep tests and debug builds unpacked.

Use `tdd-go` for behavioral fixes. Re-run the failing command and relevant tests;
a successful cross-build is not a run on the target.
