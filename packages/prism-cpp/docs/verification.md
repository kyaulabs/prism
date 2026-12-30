# Native C++ verification

Project instructions, existing tools and the requested scope take precedence.
Skills guide selection and interpretation; native tools enforce only their actual
checks. No launcher, graph service or persistent receipt is required.

## Select the configuration and affected code

Record source state/diff, working directory, compiler/stdlib/CRT, architecture,
standard/extensions, generator, preset, build directory/type, important macros,
sanitizer mode and dependency profiles/lock identity. Reuse prior evidence only
when its recorded source/diff, generated inputs, dependencies, toolchain, flags
and configuration still match the current task. Reject stale or mismatched logs
and rerun affected checks; required fresh project/PR checks still apply. Prepare
dependencies and generate real headers/sources first.
Do not fabricate declarations or delete a user's build tree to silence diagnostics.

Start from implementation, header, template, generated, build and dependency changes.
Use native build/dependency metadata and target knowledge to find consuming TUs and
dependent targets/configurations. A compile database is a set of invocations, not a
complete include, link or dependency graph. CMake File API can help with target/source
scope but does not prove all header consumers or link dependencies.

Preserve multiple commands for one source when macros, flags, architecture or
configuration differ. Deduplicate only visibly equivalent invocations. A public
ABI change can require dependent targets and integration tests. When metadata is
insufficient, broaden to all owned TUs/targets in the relevant configured matrix.
Disclose exclusions or incomplete required scope instead of inventing a graph.

## Execute native checks

Use the project's native commands. For a Ninja CMake fixture, a typical sequence is:

```sh
cmake --preset debug
cmake --build --preset debug
ctest --preset debug --show-only=json-v1
ctest --preset debug --output-on-failure --no-tests=error
```

These example preset names must exist; they are not global defaults. Configure and
build necessary dependents; verify linking as well as compilation. Debug evidence
cannot establish Release or another feature variant.

- Run the pinned `clang-format --dry-run --Werror --style=file` on owned files with
  an existing style. Do not silently impose LLVM defaults. A mismatch must not edit
  source. Check version-specific options and incomplete-format diagnostics.
- Run `clang-tidy -p <build-directory> <TU>` with project-supported checks and current
  compile commands. Validate source paths, compiler arguments, build/configuration
  identity and generated prerequisites, not just JSON syntax. Missing/wrong/stale
  databases make usable AST analysis Unavailable and overall evidence incomplete;
  build, tests, formatting and source review may still pass independently. Do not
  synthesize include paths to claim complete coverage. Keep owned-header diagnostics
  visible; `clang-tidy-diff` filters output and is not full affected-code acceptance.
- Enumerate then execute the same CTest filter and configuration. Record selected,
  executed, disabled/skipped and failed counts. Zero required selected tests is
  Failed; listing alone is Not run. An all-skipped run cannot establish Passed.
- Use separate ASan/UBSan and TSan builds, supported flags/runtime and relevant
  workloads. Inspect reports as well as process status. Recovering UBSan may print
  `runtime error:` and exit zero: that is Failed. For Clang, a supported strict policy
  is `-fno-sanitize-recover=all` and/or `UBSAN_OPTIONS=halt_on_error=1`. Retain the report.
  A generic nonzero status alone does not prove the expected detector fired.
- Review ownership/borrowing, async shutdown, units/IDs/overflow, error boundaries,
  capacity/exhaustion and synchronization. Measure performance separately in an
  optimized build when relevant; sanitizers cannot prove timing, all lifetimes,
  race freedom, determinism or hardware behavior.

Use argument arrays or separately quoted native arguments with the intended cwd.
Compile commands are metadata, not arbitrary shell fragments. Respect paths with
spaces, Windows drive letters and separators. Never add a general shell decoder.

## Smallest single-executable release

Build one native C++20 executable per target. Use the standard library and OS APIs,
no frameworks and only indispensable third-party dependencies. Compile required
immutable assets into the application; never embed credentials. No companion DLLs,
plugins, data files or installers. Check actual runtime imports on the target.
Use static linkage for necessary non-system libraries where supported and licensed;
fully static linking is not always smaller or compatible with the target OS.

Target the minimum supported OS, runtime ABI and CPU, not the build host. Avoid
`-march=native` for portable releases. Test on the oldest supported platform and
CPU where possible; report untested targets separately.

Measure a normal optimized baseline, then compare `-Os` and supported `-Oz`,
section garbage collection, link-time optimization and stripping. For example,
on Clang/Linux with LLD, in a task-owned build directory:

```sh
clang++ -std=c++20 -O2 main.cpp -o baseline
clang++ -std=c++20 -Oz -flto -fuse-ld=lld -ffunction-sections -fdata-sections \
  -Wl,--gc-sections -s main.cpp -o app
wc -c baseline app
readelf -d app
```

Use equivalent target-scoped options with the project's compiler and linker.
Preserve required diagnostics, hardening, exception handling and RTTI semantics.
Keep debug symbols separately when needed. Test the executable from a clean
location with only the target OS; check normal output, failures and exit status.

Always try executable compression when supported. Use an approved build-time tool
such as UPX only for formats that decompress in memory at launch. On a separate
unsigned candidate try `upx --best -o packed app`, then `upx -t packed` and
`wc -c app packed`. Compare promising variants after compression too; the smallest
input need not produce the smallest file.

Repeat the on-target tests. Trace filesystem activity during launch, including
child processes: inspecting the directory afterward misses deleted temporary
files. Reject disk extraction, sidecars or weakened hardening. An archive or a
successful integrity check alone does not meet the requirement.

## Reproducibility and regressions

Build the same revision twice in separate clean directories. Match the target,
generated inputs and dependencies. Record and reuse tool versions, flags and
compression settings. Compare unsigned executables after any compression
(e.g. `cmp build-a/app build-b/app`). A byte mismatch fails reproducibility;
check embedded paths, `__DATE__` and `__TIME__`.
Sign as required and retest the final file.

Compare the final executable with the previous release. To isolate compression
costs, also measure the current build unpacked. Use the same hardware, OS,
workload and cache conditions. Record:

- Final bytes and cold-start time from launch to first useful output or readiness.
  Repeat runs, report the median and range, and separate warm-cache results.
- Peak resident memory under load and idle resident memory when applicable.
  [Measure allocations](../skills/cpp-stack/references/performance.md) separately;
  avoid repeated growth and retaining oversized buffers between requests.

Report deltas and trade-offs against project budgets, not universal thresholds.
If no comparable prior release exists, record a baseline, not a regression verdict.
Ship only the smallest verified executable meeting project requirements. If
compression is unavailable, unsafe or larger, report why and retain the unpacked
candidate. Block the release if required compression cannot be verified.

## Report

For each check use Passed, Failed, Unavailable, Not run or Not applicable, with
commands, versions, scope and material diagnostics. Incomplete qualifies scope or
overall evidence, not a sixth outcome. State the next concrete action for a missing
required check; continue useful independent checks. Check-only mode never fixes
source, updates dependencies or performs Git/delivery operations implicitly.

Repository fixture results and evaluator scenarios live in `tests/Fixtures/Cpp`
in the source checkout (not this npm archive). Detector-validation success means
an intentionally defective fixture was caught, not that its product code passed.
Only the executed tool/platform matrix in the package README is claimed. NGEN,
Windows, GPU and performance support require separate evidence.

References: [CTest](https://cmake.org/cmake/help/latest/manual/ctest.1.html),
[clang-tidy](https://clang.llvm.org/extra/clang-tidy/),
[UBSan](https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html),
[ASan](https://clang.llvm.org/docs/AddressSanitizer.html),
[TSan](https://clang.llvm.org/docs/ThreadSanitizer.html),
[Clang options](https://clang.llvm.org/docs/CommandGuide/clang.html),
[UPX](https://upx.github.io/).
