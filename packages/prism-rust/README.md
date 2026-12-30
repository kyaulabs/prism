# Prism Rust

Project-local Rust guidance for Pi: `rust-stack`, `rust-build`, `tdd-rust`,
`rust-review` and `/check-rust [scope]`: **4 skills and 1 prompt**. No extension,
runtime dependency or build wrapper. Core is optional.

## Install and discover

```sh
pi install --local /absolute/path/to/prism/packages/prism-rust
```

Review the package before trusting the project. Run `/reload` after changes.
Use `/skill:rust-stack` for design or `/check-rust my-crate` for scoped verification.
After npm publication, substitute `npm:@kyaulabs/prism-rust@<released-version>`
with the exact published version for the local path.

## Scope

Build native Rust applications with `std`, no frameworks and no external crates
unless indispensable. Ship one executable per target. Compare release profiles
and try compression that expands in memory at launch, never to a temporary
executable. See [verification](docs/verification.md) for release checks and
unsupported targets. The project supplies the tools; package installation does
not build, compress or certify an application.
