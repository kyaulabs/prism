# Native Rust verification

Start with project instructions and the requested scope. Record working directory,
`rustc -Vv`, Cargo version, workspace, package, target, profile, features and lock
identity. Include dependents of changed APIs, build scripts and generated inputs.
Use `cargo tree --locked -i <crate>` for reverse dependencies. Check the relevant
workspace if scope is uncertain. Respect offline and locked builds; don't silently
regenerate a lockfile. Cargo can execute build scripts and proc macros even during
checks; only build trusted code.

## Native checks

Example for a locked workspace with a package and binary both named `app`:

```sh
cargo fmt --all -- --check
cargo clippy --locked -p app --all-targets
cargo test --locked -p app -- --list
cargo test --locked -p app
cargo build --locked --release -p app --bin app
```

Use project lint policy. Inspect actual test results, including ignored, filtered
and documentation tests. Listing and `--no-run` are not execution. Keep the same
package, target and feature selection across checks. Exercise supported feature
sets separately; `--all-features` can hide missing defaults or select mutually
exclusive backends. A cross-build needs a target runner to verify behavior.

## Smallest single-executable release

Select just one native `--bin`. Use `std`, no frameworks and only indispensable
crates. Check transitive features and native linkage. Embed required immutable
data with `include_bytes!` or `include_str!`; never embed credentials.

Record the normal release size. Compare `opt-level = "s"` and `"z"` against it;
`"z"` doesn't always win. For example, try these settings in an isolated build
without rewriting the workspace profile:

```sh
cargo build --locked --release -p app --bin app --target-dir out/small \
  --config 'profile.release.opt-level="z"' --config 'profile.release.lto=true' \
  --config 'profile.release.codegen-units=1' --config 'profile.release.strip="symbols"'
wc -c target/release/app out/small/release/app
```

Adjust paths for configured targets and directories. Preserve required symbols and
hardening. Only consider `panic = "abort"` if cleanup and recovery contracts allow
it; test the actual executable, not just the test harness. Inspect runtime imports
(for example `readelf -d` on ELF). Run with only the executable and target OS from
a clean directory; check output, exit status, failure paths and embedded data.

Always try executable compression when supported. Use an approved build-time tool
such as UPX only for formats that decompress in memory at launch. On a separate
unsigned candidate try `upx --best -o out/packed out/small/release/app`, then
`upx -t out/packed` and `wc -c out/small/release/app out/packed`. Compare promising
variants after compression too; the smallest input need not produce the smallest file.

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
all ignored is Not run. State what would complete missing evidence. Check-only
work does not authorize repairs, lock changes or publication.

References: [Cargo profiles](https://doc.rust-lang.org/cargo/reference/profiles.html),
[Cargo test](https://doc.rust-lang.org/cargo/commands/cargo-test.html),
[UPX](https://upx.github.io/).
