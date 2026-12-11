# BigBrother System (BBS)

BBS tracks task ownership, agent handoffs, and separately reviewable feature changes.

## Quick setup

Windows PowerShell (after this repository is published):

```powershell
irm https://raw.githubusercontent.com/delight0517/BigBrother-System/main/setup.ps1 | iex
```

Installs into the current user's LocalAppData without administrator rights. Requires Git and Node.js 22.12 or later.

## Feature capsules

Record a feature with its purpose, owner, base/candidate commits, and exact paths. Compare its code diff, export a patch, remove unwanted hunks, then stage only the reviewed patch:

```powershell
bbs create --root . --out .bbs/capsules/timer.json --feature timer-auto-start --title "Timer auto-start" --objective "Start after checks pass" --task bb-123 --session session-abc --base <base-sha> --head <candidate-sha> --path mobile/lib/timer.dart
bbs compare --root . --capsule .bbs/capsules/timer.json
bbs export --root . --capsule .bbs/capsules/timer.json --out .bbs/review/timer.patch
# Review/edit, then:
bbs integrate --root . --patch .bbs/review/timer.patch
git diff --cached
```

BBS task reservations remain the cooperative ownership record; they are distinct from Git staging. This starter implements feature capsules. Canonical task authority and cross-agent takeover integration are a separate feature in progress.

See [CHANGESETS.md](CHANGESETS.md). Run `npm test` for focused checks.

MIT licensed.
