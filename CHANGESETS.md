# Feature change sets

Every capsule has one stable feature ID, objective, BBS task ID, owner session, base commit, candidate commit, and exact paths. Keep separate features in separate tasks and commits.

Use `bbs compare` to inspect one feature's code diff. `bbs export` writes a patch into a new file. Review it and remove unwanted files or hunks in an editor. `bbs integrate` stages only that reviewed patch into the destination index; inspect `git diff --cached` before committing. Source work is never copied wholesale.

Capsules are metadata, not ownership gates. BBS task reservations remain the cooperative ownership record. A local command does not block writes from unrelated processes.
