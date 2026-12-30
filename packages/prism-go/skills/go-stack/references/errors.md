# Error and cleanup boundaries

Return errors for expected failures. Add context at the boundary that knows the
operation, without disclosing sensitive input. Wrapping with `%w` lets callers
inspect the underlying error with `errors.Is` or `errors.As`; do it only when that
identity belongs to the public contract. Return a literal `nil` error on success,
not a typed nil pointer stored in an interface.

Process bytes returned by `Read` before handling a simultaneous error. Bound reads
of untrusted input. Check write, flush and final close errors when they determine
whether output was committed. Defer cleanup only after acquisition succeeds;
move per-item cleanup into a helper rather than accumulating defers in a loop.

Keep `os.Exit` and `log.Fatal` out of paths with pending defers. Return to `main`
first. Test the public exit status, stdout and stderr separately.

References: [Working with errors](https://go.dev/blog/go1.13-errors),
[io.Reader](https://pkg.go.dev/io#Reader).
