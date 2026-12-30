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

Build one native command without frameworks or nonessential dependencies. Embed
required immutable data with `//go:embed`; never include secrets. For a compatible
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

Sign as required after compression and retest the final file. Ship only the
smallest verified executable per target. Record tool versions, options, byte counts
and any startup trade-off. If compression is unavailable, unsafe or larger, retain
the smallest verified unpacked build and report why. If compression is required
for acceptance, mark the release blocked rather than claiming it passed.

## Report

Give commands, configuration, findings and limits. Use Passed, Failed, Unavailable,
Not run or Not applicable per check. Zero required tests selected is Failed;
all skipped is Not run. State what would complete missing evidence. Check-only
work does not authorize repairs, dependency updates or publication.

References: [Go commands](https://pkg.go.dev/cmd/go), [linker](https://pkg.go.dev/cmd/link),
[race detector](https://go.dev/doc/articles/race_detector), [UPX](https://upx.github.io/).
