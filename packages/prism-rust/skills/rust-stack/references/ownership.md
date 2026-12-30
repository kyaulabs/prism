# Ownership and concurrency

Distinguish borrowed views from owned data. Check who may mutate or reallocate
storage while a pointer is retained, especially across FFI. Keep `unsafe` narrow:
document validity, initialization, alignment, aliasing, lifetime and thread-safety
requirements. A safe caller must not be able to violate them. Test the safe
boundary, not an invalid reference that already causes undefined behavior.

Prefer scoped threads for borrowed work when the toolchain supports them. An
`Arc` shares ownership, not synchronized mutation. Keep critical sections short,
check lock ordering and release guards before callbacks, blocking waits or
`.await`. Decide how poison, worker panic and channel closure reach the caller.

Bound queues and workers. For shutdown, account for all sender clones before
waiting for a receiver to finish, then join workers and inspect their results.
Test early cancellation and full queues with explicit synchronization.

References: [Ownership](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html),
[synchronization](https://doc.rust-lang.org/std/sync/),
[unsafe code](https://doc.rust-lang.org/reference/unsafe-keyword.html).
