# Prism Go

Project-local Go guidance for Pi: `go-stack`, `go-build`, `tdd-go`, `go-review`
and `/check-go [scope]`: **4 skills and 1 prompt**. No extension, runtime dependency
or build wrapper. Core is optional.

## Install and discover

```sh
pi install --local /absolute/path/to/prism/packages/prism-go
```

Review the package before trusting the project. Run `/reload` after changes.
Use `/skill:go-stack` for design or `/check-go ./cmd/app` for scoped verification.
After npm publication, substitute `npm:@kyaulabs/prism-go@<released-version>`
with the exact published version for the local path.

## Scope

Build native Go applications with the standard library, no frameworks and no
third-party modules unless indispensable. Ship one executable per target. Measure
size reductions and try compression that expands in memory at launch, never to a
temporary executable. See [verification](docs/verification.md) for release checks,
including how to report unsupported targets. The project supplies the tools;
installing this package does not build, compress or certify an application.
