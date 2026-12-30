# Goroutine lifetime and cancellation

Name who starts each goroutine, what stops it and who waits for it. Propagate
`context.Context` through blocking calls, release derived contexts and make
channel sends interruptible when a consumer can leave early. Cancellation is a
signal, not a join. Close a shared output only after every sender has stopped.

Bound both active workers and queued work. Decide what a full queue means to the
caller. Do not hold a lock across a blocking send, callback or external I/O if the
receiver can need that lock. Avoid copying synchronization values after first use.

Test early consumer exit, worker failure and cancellation while blocked. Use a
channel or another explicit signal to arrange the state; a sleep does not prove
that a worker reached it. Check shutdown completes and no late writes occur.

References: [Pipelines](https://go.dev/blog/pipelines),
[Go memory model](https://go.dev/ref/mem).
