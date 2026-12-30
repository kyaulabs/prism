---
name: rust-stack
description: Design, implement or review native Rust applications, ownership boundaries and standard-library solutions.
---

# Rust stack

Inspect project instructions, workspace and member manifests, edition, minimum
supported Rust version, toolchain pin, features and target. Do not silently change
these to gain a library API or satisfy a new dependency.

- Start with one native binary, safe Rust and `std`. No frameworks. Use external
  crates only for indispensable capabilities the project and `std` cannot supply
  safely. Explain the gap and check defaults, transitive crates, build scripts,
  native libraries and size. Enable only necessary features.
- Keep process I/O and exit decisions in `main`. Express domain invariants with
  types and checked constructors. Prefer slices and `&str` for borrowed inputs;
  give long-lived results an explicit owner. Don't add `clone`, `Arc` or `unsafe`
  just to silence the compiler.
- Trace [ownership and concurrency](references/ownership.md) through threads,
  drops and foreign calls. Specify [error and panic boundaries](references/errors.md)
  before choosing a release profile.

Use `tdd-rust` for changes and `rust-review` for review. Follow `rust-build` and
[verification](../../docs/verification.md) for releases: minimize one self-contained
native executable per target and try in-memory decompression at launch, without sidecars.
