# Errors and panic behavior

Represent absence with `Option` and recoverable failure with `Result`. Preserve
causes and give callers enough information to distinguish retryable input or I/O
failures from defects. Use `?` where conversion preserves that contract. Translate
errors to diagnostics and exit codes at the application boundary.

Check size conversions and arithmetic with `try_from`, `checked_*` or an explicit
overflow policy. Don't rely on debug overflow traps. Bound allocations, account
for partial I/O and explicitly flush buffered output when a failure must be reported.

Audit `unwrap`, indexing and `expect` on external data. A panic isn't normal input
handling. `panic = "abort"` changes cleanup and recovery: no unwinding through
stack frames, and `catch_unwind` cannot recover an abort. Test the actual release
process separately; the normal test harness does not verify abort behavior.

References: [Error handling](https://doc.rust-lang.org/book/ch09-00-error-handling.html),
[panic profiles](https://doc.rust-lang.org/cargo/reference/profiles.html#panic).
