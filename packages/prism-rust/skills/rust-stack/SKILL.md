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

Protect correctness and security first. Ship one self-contained executable per
target. Minimize dependencies, then file size, then runtime and memory costs.

Use `tdd-rust` for changes and `rust-review` for review. Follow `rust-build` and the
[release checks](../../docs/verification.md) to verify reproducibility, try
compression with in-memory decompression at launch and measure regressions.
