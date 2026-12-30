# Native Go verification

Start from project instructions and the requested scope. Record working directory,
Go version, module/workspace, target, tags, cgo and dependency mode. Check affected
packages and their importers. `go list -deps` follows imports, not reverse users.
When uncertain, check each relevant module; `./...` from one module does not cover
nested modules. Preserve vendor mode and locks. Use an isolated copy if commands
could change tracked module files or generated inputs.

## Native checks

Example for one module with a committed module graph and a `cmd/app` command:

```sh
gofmt -l ./cmd/app
go vet -mod=readonly ./...
go test -mod=readonly -count=1 -json ./...
go test -mod=readonly -race -count=1 ./...
```

Check all affected owned Go files. A filename from `gofmt -l` is a mismatch even
with exit zero. Inspect test events for the intended cases, failures and skips;
`[no test files]`, a missing match or an all-skipped run proves no behavior.
Require actual execution for a fresh result. Race detection needs a supported
platform and cgo; keep it separate from the pure-Go release. It covers only paths
exercised. Do not run untrusted generators or interpolate scope into shell commands.

## Smallest single-executable release

Build one native command without frameworks or nonessential dependencies. Target
the minimum supported OS and CPU. Check `GOOS`, `GOARCH` and architecture levels
such as `GOAMD64` rather than assuming the build host's capabilities. Test on the
oldest supported target where possible; report untested targets separately.

Embed required immutable data with `//go:embed`; never include secrets. For a compatible
pure-Go target, compare the same source and configuration in an empty, task-owned
output directory (`out` here):

```sh
CGO_ENABLED=0 go build -mod=readonly -o out/baseline ./cmd/app
CGO_ENABLED=0 go build -mod=readonly -trimpath -ldflags='-s -w' -o out/app ./cmd/app
go version -m out/app
wc -c out/baseline out/app
```

Keep required version flags and diagnostics. Inspect linked libraries with target
tools (for example `readelf -d` on ELF); module metadata alone doesn't prove
self-containment. Run from a clean directory with only the executable and the
target OS. Check real output, exit status, failures and relevant DNS/user lookups.

Always try executable compression when supported. Use an approved build-time tool
such as UPX only for formats that decompress in memory at launch. On a separate
unsigned candidate try `upx --best -o out/packed out/app`, then `upx -t out/packed`
and `wc -c out/app out/packed`. Compare promising variants after compression too;
the smallest input need not produce the smallest file.

Repeat the on-target tests. Trace filesystem activity during launch, including
child processes: inspecting the directory afterward misses deleted temporary
files. Reject disk extraction, sidecars or weakened hardening. An archive or a
successful integrity check alone does not meet the requirement.

## Reproducibility and regressions

Build the same revision twice in separate clean directories. Match the target,
generated inputs and dependencies. Record and reuse tool versions, flags and
compression settings. Compare unsigned executables after any compression
(e.g. `cmp build-a/app build-b/app`). A byte mismatch fails reproducibility;
check `-trimpath`, VCS metadata and timestamps injected by linker flags. Preserve
required provenance. Sign as required and retest the final file.

Compare the final executable with the previous release. To isolate compression
costs, also measure the current build unpacked. Use the same hardware, OS,
workload and cache conditions. Record:

- Final bytes and cold-start time from launch to first useful output or readiness.
  Repeat runs, report the median and range, and separate warm-cache results.
- Peak resident memory under load and idle resident memory when applicable.
  Use `go test -bench . -benchmem` on relevant benchmarks to find avoidable
  allocations. Bytes per operation do not measure retained heap or process memory.

Report deltas and trade-offs against project budgets, not universal thresholds.
If no comparable prior release exists, record a baseline, not a regression verdict.
Ship only the smallest verified executable meeting project requirements. If
compression is unavailable, unsafe or larger, report why and retain the unpacked
candidate. Block the release if required compression cannot be verified.

## Report

Give commands, configuration, findings and limits. Use Passed, Failed, Unavailable,
Not run or Not applicable per check. Zero required tests selected is Failed;
all skipped is Not run. State what would complete missing evidence. Check-only
work does not authorize repairs, dependency updates or publication.

References: [Go commands](https://pkg.go.dev/cmd/go), [linker](https://pkg.go.dev/cmd/link),
[race detector](https://go.dev/doc/articles/race_detector), [UPX](https://upx.github.io/).
