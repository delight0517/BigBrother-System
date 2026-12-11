# BigBrother System (BBS)

BBS tracks task ownership, agent handoffs, and separately reviewable feature changes.

## Quick setup

Windows PowerShell (after this repository is published):

```powershell
irm https://raw.githubusercontent.com/delight0517/BigBrother-System/main/setup.ps1 | iex
```

Installs into the current user's LocalAppData without administrator rights. Requires Git and Node.js 22.12 or later. Task data stays under the user's LocalAppData BBS directory. Set `BBS_NO_PATH_UPDATE=1` before running the script to install without changing the user's PATH.

## Tasks and takeover

```powershell
bbs task begin --objective "Fix timer pause behavior" --session chat-123 --path mobile/lib/timer.dart
bbs task checkpoint --id bb-... --session chat-123 --text "Cause isolated; baseline preserved"
bbs task handoff --id bb-... --session chat-123 --reason "Continue after comparing the other feature capsule"
bbs task takeover --id bb-... --session chat-456 --request-ref "User directed continuation from chat 789"
bbs task list
```

Active reservations reject overlapping paths. Only the recorded owner may checkpoint, hand off, or release. A new owner can take over only after handoff, and the request reference is written into task history. A completed, blocked, or cancelled task must include release evidence.

The local ledger serializes writers with an exclusive lock file and atomic replacement. If a process dies while holding the lock, inspect and remove the stale `tasks.json.lock` manually before retrying. This is cooperative CLI enforcement; it cannot prevent an unrelated program from writing files.

## Feature capsules

Record each feature with its purpose, owner, base/candidate commits, and exact paths. Compare its code diff, export a patch, remove unwanted hunks, then stage only the reviewed patch:

```powershell
bbs create --root . --out .bbs/capsules/timer.json --feature timer-auto-start --title "Timer auto-start" --objective "Start after checks pass" --task bb-123 --session chat-123 --base <base-sha> --head <candidate-sha> --path mobile/lib/timer.dart
bbs compare --root . --capsule .bbs/capsules/timer.json
bbs export --root . --capsule .bbs/capsules/timer.json --out .bbs/review/timer.patch
# Review/edit, then:
bbs integrate --root . --patch .bbs/review/timer.patch
git diff --cached
```

See [CHANGESETS.md](CHANGESETS.md). Run `npm test` for focused checks. Tests cover handoff, path conflicts, and selecting an individual diff hunk. This standalone OSS implementation is an initial local BBS edition; it is not yet a replacement for the installed BigBrother authority service.

MIT licensed.
