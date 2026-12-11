# Feature change sets

Every capsule has one stable feature ID, objective, BBS task ID, owner session, base commit, candidate commit, and exact paths. Keep separate features in separate tasks and commits.

Use `bbs compare` to inspect one feature's code diff. `bbs export` writes a patch into a new file. Review it and remove unwanted files or hunks in an editor. `bbs integrate` stages only that reviewed patch into the destination index; inspect `git diff --cached` before committing. Source work is never copied wholesale.

The task ledger records reservation paths, owner session, checkpoints, handoff, takeover request reference, and release evidence. Conflicting active path scopes are rejected. Takeover requires a recorded handoff by the current owner. Task and capsule records remain separate so task lifecycle and feature review status cannot be confused.

These gates coordinate BBS clients that use the local ledger. They do not block unrelated processes or provide OS-level write enforcement. Keep the machine-local task ledger out of public source history.
