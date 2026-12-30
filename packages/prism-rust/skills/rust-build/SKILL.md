---
name: rust-build
description: Build, size-optimize or diagnose a native Rust executable, including Cargo features, linking, profiles and release compression.
---

# Build and diagnose Rust

1. Record the workspace root, package, binary, toolchain, target triple, profile,
   linker, feature set and lockfile. Read relevant Cargo configuration and any
   build scripts before running a trusted build.
2. Reproduce the exact failure. Separate dependency resolution and feature
   unification from build-script, proc-macro, compiler and linker errors. Inspect
   `cargo tree --locked -e features` for the same package and target. Build scripts
   and proc macros run on the host, not the cross-compilation target.
3. Keep the edition, minimum Rust version and `Cargo.lock` intact. Don't run
   `cargo update`, install targets, disable diagnostics or add crates to make a
   failing command pass. Use `tdd-rust` for behavior fixes, then repeat the
   command and affected tests. `cargo check` does not verify a final link.
4. For application releases use [verification](../../docs/verification.md).
   Build one native binary without frameworks or nonessential crates. Compare
   size profiles and try compression with in-memory startup decompression. Check
   required libraries, final byte counts and behavior on target. Keep development
   and diagnostic profiles separate.
