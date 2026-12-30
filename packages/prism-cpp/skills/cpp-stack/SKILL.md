---
name: cpp-stack
description: Design, implement or review native C++20 applications, standard-library solutions, ownership and concurrency.
compatibility: Conventional C++20 headers and translation units; native tooling is project-owned. Named language modules are outside the initial path.
---

# C++ stack

Default to native C++20, no frameworks and no third-party dependencies. Use the
standard library and platform APIs. Add a dependency only when indispensable:
explain the missing capability, why existing options cannot provide it safely,
transitive costs and binary impact. Preserve explicit project contracts; surface
conflicts rather than silently migrating an existing target.

Protect correctness and security first. Ship one self-contained executable per
target. Minimize dependencies, then file size, then runtime and memory costs.
Follow the [release checks](../../docs/verification.md) to verify reproducibility,
try compression with in-memory decompression at launch and measure regressions.

## Process

1. Read project AGENTS, relevant CONTEXT/ADRs and target configuration. Identify the exact language mode, supported compiler/standard library and exceptions/RTTI policy.
2. Identify owners, borrowers, mutation and failure boundaries for the task.
3. Load only relevant references:
   - [Lifetime](references/lifetime.md): RAII, borrowing, moves, callbacks and shutdown.
   - [Strong types](references/strong-types.md): IDs, units, ranges and generations.
   - [Errors](references/errors.md): C++20 results and exception boundaries.
   - [Concurrency](references/concurrency.md): synchronization, capacity and worker lifetime.
   - [Performance](references/performance.md): allocation budgets and measurements.
   - [Build tooling](references/build-tooling.md): standards, ABI and native verification.
4. Implement or review against those contracts. Separate language rules from project policy and measured claims from assumptions.

## Rules

No blanket STL, exceptions or RTTI ban. No implicit C++23 dependency (including `std::expected`). No renderer, game architecture, global scheduler or fixed allocation budget. Project tools enforce configured checks; skills supply guidance, not enforcement.

Use `tdd-cpp` for behavior changes, `cpp-build` for build failures, `cpp-review` for review and `/check-cpp` for scoped checks. Core guidance remains optional context, not a runtime dependency or mandatory skill chain.

## Gotchas

- A raw pointer, reference, span or string_view does not prove its owner remains alive.
- An integer alias is not a distinct ID type; reserve is not a capacity limit.
- A Prism module is a Pi package, not a C++ named language module or engine plugin ABI.
