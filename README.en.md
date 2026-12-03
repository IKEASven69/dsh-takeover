<p align="center"><img src="assets/icon.svg" width="72" height="72" alt="dsh-takeover logo"></p>

# dsh-takeover · Session Takeover

**Take over any agent's half-finished work and keep going — read-only session pull from twenty-three CLIs, one-click check-in, pickup on start. Sessions and memory both hand over.**

[![npm](https://img.shields.io/npm/v/@cold777/dsh-takeover)](https://www.npmjs.com/package/@cold777/dsh-takeover) ![tests](https://img.shields.io/badge/tests-passing-brightgreen) ![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.0--rc.2-orange) ![Node](https://img.shields.io/badge/node-%3E%3D22-green) ![license](https://img.shields.io/badge/license-MIT-lightgrey)

- **Take over**: a task half-done in Claude Code — one `/resume-claude` injects a six-section handoff card into the current session and the model just continues;
- **Hand off**: session too long, switching environments? `/handoff` checks the current session out as a card that any agent can pick up on start;
- **Across machines**: `handoff_sync` moves the inbox over your own git repo in one command — consumed cards never replay on the other machine; the zero-setup `HANDOFF_HOME`-on-a-synced-drive path still works, and cards stay readable from your phone.

## Install (30 seconds)

**npm package name** (paste it in the "Plugins → Add plugin" dialog; CN users resolve via npmmirror automatically):

```
@cold777/dsh-takeover
```

**CLI (GitHub source, works right now):**

```bash
dsh plugin --profile web add github:IKEASven69/dsh-takeover
```

**Settings card:** DSH Settings → Plugins → Add plugin → paste `github:IKEASven69/dsh-takeover`

**Let your agent install it** — send this to your DSH agent verbatim:

> Please install the dsh-takeover plugin: run `dsh plugin --profile web add github:IKEASven69/dsh-takeover`. When it finishes, restart the DSH web app, confirm dsh-takeover is enabled under Settings → Plugins, then report the result back to me.

Works out of the box (built artifacts are committed — no local toolchain). Pin a release: `github:IKEASven69/dsh-takeover#v0.30.0`. Requires DSH ≥0.2.0-rc.2 and Node ≥22.

## First 30 seconds

| You want to | Say / type | What happens |
|---|---|---|
| Take over a foreign session | `/resume-claude` (or plain words: "take over the latest Claude Code session") | Read-only pull → six-section card injected into the live turn → the model continues |
| Hand the current session off | `/handoff` | Current session distilled into a protocol card, uncommitted changes attached as a patch |
| Pick up on start | `/inbox` | List pending cards → verify and sign for one → context injected, keep working |
| Browse before deciding | Click the "Relay" chip next to the composer | Workstation opens: browse twenty-three agents' recent sessions ("running" filter judged by takeover-liveness evidence — native running state is unknowable and labeled as such), one-click takeover (a five-check preflight verdict card runs first: take over directly / take over with listed wounds / recommend declining), check-out, memory snapshot; inbox pinning / full-text search / dismissed-card restore / directed-pickup grouping, plus context-pressure alerts (a persistent occupancy ring by the composer + a "keep going vs. hand off now" decision basis and an actionable recovery card when alerted), a rescue report shown in place after a successful 🛟 lifeboat rescue (pre-rescue waterline / the six rescued sections / the four-step recovery guide — displayed, never executed), the read-only bus checkup (session doctor), the relay ledger, and automatic host-upgrade insurance snapshots; `Ctrl/⌘+K` opens a command palette for view switching / one-click takeover / exports / settings, with G-chord and J/K/Enter keyboard flow and a `?` cheat sheet |
| Reply to the other side | `handoff_inbox` (action=reply) | A human reply is delivered back to the card's source session through the host session controller; if the target session was manually stopped it refuses to deliver (a user stop wins), and unreadable session status means no delivery |
| Preview before deposit / undo after | `handoff_push` (`dry` / `undo`) | `dry` lists what would be written, file by file, with zero disk writes (to create / to overwrite / unchanged — overwrite rows show what they would replace); `undo` rolls back every card-attached file that deposit wrote, two-step confirmed |
| Continue a different way | `handoff_inbox` (action=clear-continue / continue-new) | clear-continue: snapshot a fallback anchor card first, then reset the working set in place (two-step confirm, irreversibility stated up front); continue-new: open a clean new host session for this card and deliver its pickup command |
| Hand memory over too | Workstation → Memory snapshot → select and pack | CLAUDE.md / AGENTS.md and friends packed into a card; the receiver absorbs them per its "suggested loads"; after absorption a memory-drift audit runs automatically (a five-way diff — added / missing / outdated / contradictory / downgraded — rides the receipt) |

## How it works (60 seconds)

**The filesystem is the bus.** One card per `.md` file in `~/.handoff/pending/`: writing is delivery, pickup moves it to `archived/` (rolling 50 kept; consume-and-archive, a second pickup of the same id errors).

**A card = Markdown + YAML frontmatter + six body sections** (goal / files involved / how far it got / what's left / where it stopped / reader warnings), carrying a four-state evidence ledger (CURRENT_OBSERVED / HISTORY_REPORTED / MISMATCH / UNAVAILABLE) — historical claims never masquerade as present fact. Uncommitted changes in a git repo are attached as a patch automatically (refused above 512KB, never truncated). The card protocol only adds fields and never changes semantics — optional semantic fields travel in `extras`: trust and expiry (trust / validUntil / evidence), cross-agent messaging metadata (returnTo / accepts / returns / priority / timeout), browser scene (login-gated sites with confidence; cookie/credential-shaped keys are stripped and never echoed), and memory-governance sign-off policy (contributor / consumer / reviewBeforeInject / memoryVersion / sources). Absent fields mean an old card — zero breakage.

**Trust lives in the file.** First push generates a bus signing key; cards carry machine signatures; pickup rules three ways — `ok / tampered / no-key`. Tampering is detectable, cross-trust-domain never false-positives.

**Failures are legible, actions get receipts.** Every failure path carries a stable reason code (a closed set of 35) with plain-language copy in both languages; the raw code stays attached for reconciliation. Workbench actions report through one three-color banner (success green / failure red / pending-confirmation yellow, auto-dismissing after 8 seconds). Deposits can be previewed with `dry` (zero disk writes) and rolled back with `undo` (two-step confirmed; every card-attached file from that deposit is reverted, recorded in an undo ledger).

**Zero writes on read; write-back limited to memory/config, two-step confirmed, originals restorable.** Pull and pickup write nothing to any foreign agent's session store, never replay historical tool calls; raw text never enters the card — only pointers. Write-back has exactly two explicit actions: `handoff_absorb` (lands a picked-up memory card's entries into the target memory file — two-step confirm, per-entry dedup, pre-write snapshot) and `handoff_env inject` (merges backup-manifest MCP/skills entries into the target config — two-step confirm, add-only never overwrite, checkpoint rollback). Foreign session stores are never written (THREAT-MODEL T8 hard line); hooks/permissions/plugin registration are semantically non-equivalent and explicitly out of scope.

## Support surface & tiered promises

The twenty-three readers are not one uniform promise — three tiers, each kept at its own level (counts follow the `src/providers.ts` registry):

| Tier | Coverage | Promise |
|---|---|---|
| **Tier 1 · Seamless** | DSH (the host) + the original nine: claude / codex / opencode / zcode / pi / workbuddy / cursor / grok / gemini | The mature readers that shipped in 0.1.0 and have ridden through multiple release cycles — reads work out of the box with zero configuration; claude / zcode layouts are pinned byte-for-byte by golden corpora, and zcode / opencode additionally get live smoke runs against real local sessions (see [Quality & evidence](#quality--evidence)) |
| **Tier 2 · Takeover-able** | Fourteen this release: kimi / codebuddy / qoder / kiro / copilot / devin / mimo / aider / cline / continue / qwen / antigravity / openclaw / goose | Adapters written from upstream source and public record captures; if the local records exist, takeover works. Two honest degradations — **mimo**'s app-data directory name is not fully verified (when no candidate directory exists the reader reports itself unavailable, `HANDOFF_ROOT_MIMO` points directly at the db file), and **goose**'s data paths are derived from upstream source, unverified on real machines (same honest note when no candidate matches, `HANDOFF_ROOT_GOOSE` points directly) |
| **Tier 3 · Cloud strategy** | Three paths: vendor gates (`--teleport` / gRPC Attach), artifact level (repo baseline + four-step restore), export drop (`exports/<provider>/`) | Any cloud session that can be exported to a file is ingested as-is by its reader; **cross-vendor cloud session-level takeover is zero across the industry** — no cloud API, no auth surface (see [Cross-machine / cloud](#cross-machine--cloud)) |

The write promise is identical across all three tiers: zero writes on read, write-back limited to memory/config with two-step confirm, originals snapshot-restorable, and **foreign harness session stores are never written** (THREAT-MODEL T8 hard line).

## All in one · Four axes, one chain

Handover is never one thing — it is four. All four share the same `handoff: 1` card format, the same `~/.handoff` bus, and the same git sync chain; on the user's side it is always a single command:

- **Session axis**: `/handoff` distills a half-finished session into a six-section card; any agent picks it up with `/inbox` and keeps going;
- **Context axis**: uncommitted changes ride along as a patch and the repo baseline (origin / HEAD / branch) travels on the card — a new machine restores the exact scene via clone → checkout → apply → run tests;
- **Memory axis**: CLAUDE.md / AGENTS.md and friends are packed into a card; the receiver absorbs them into its own memory files via the "suggested loads" section;
- **Config axis**: the manifest + pointer of the encrypted family backup rides the card while the encrypted blob travels with the sync — restore on a new machine with a dry preview → confirm apply → rollback.

What does one card carry? After one `handoff_sync` command, the other machine's inbox holds not just "where the chat left off" but the entire scene needed to keep working: the six-section session, uncommitted code, accumulated memory, and a restorable environment. The `axis` / `payload` contract markers on the card tell the receiver at a glance whether to continue working, absorb per entry, or preview before writing — four axes, all in one, one chain.

## Tools & commands reference

**Agent tools (model-callable)**

| Tool | What it does |
|---|---|
| `foreign_session_read` | Read-only pull across twenty-three agents. `action=list` lists candidates (title/time/turns); `action=show` resolves a reference (empty/`latest`, id, prefix, path, title keyword — ambiguity returns candidates, never guesses) into a structured summary: title, turns, first user message, recent progress, top-15 files, six-section card material. Raw turns only when `limit` is passed explicitly; probe/parse failures return `{ ok: false, error }` instead of throwing |
| `handoff_push` | Check the current session out as a protocol card. Sections left empty are deterministically backfilled from the session event stream (no LLM call); uncommitted changes attach as a patch; returns `{ ok, id, path, coverage, patch? }`. `dry: true` previews (same pipeline and gates as a real deposit, zero disk writes, per-file to-create / to-overwrite / unchanged); `undo` + `undoConfirm` roll back every pending/ file that deposit wrote (two-step enforced, undo-ledgered) |
| `handoff_inbox` | `action=list` pending cards; `action=load` picks one up (consume-and-archive, with signature and git-verified MISMATCH / UNAVAILABLE warnings); `action=show` reads a card without consuming it (machine anchor attached; `withContext: N` explicitly authorizes reading the tail N events from the source session via the card's pointer, capped at 50 — raw text never enters the card); `action=search` searches pending cards (`includeBody:true` matches full card text with hit excerpts); `action=pin` / `unpin` pin toggles (machine-local view, auto-invalidated when the card is consumed or dismissed); `action=restore` moves a dismissed card back from archived/ to pending/ (refused if pending/ already has a same-named file); `action=reply` delivers a human reply back to the card's source session via the host session controller (fail-closed: refuses on a manually-stopped target or unreadable status); `action=clear-continue` continues in place (two-step confirm, snapshot anchor card first); `action=continue-new` opens a clean new session for the card and delivers its pickup command; `action=v3-receipts` / `v3-team` / `v3-devices` are read-only ledger views (delivery-receipt audit / team worker status / cross-device sign-off) |
| `handoff_sync` | Machine-switch sync: `action=setup` enables (git repo URL; credentials stay with system git, never in the plugin); `action=now` pulls and pushes in one step; `push`/`pull`/`status` for one-way and read-only. Consumed cards do not replay on the other machine — archived/ is the tombstone |
| `handoff_env` | Environment backup/restore: packs the DSH family (settings / plugin registrations / session library / user skills / workspace registries / .mcp.json) into one AES-256-GCM-encrypted file that rides sync across machines; `dry` previews a three-state diff → `apply` (confirm-gated, overwritten originals auto-checkpointed) → `rollback`; `inject` writes back (explicit authorization): merges the backup's .mcp.json (MCP servers) and .agents/skills entries into the target harness's config (two-step confirm listing every write, add-only never overwrites, checkpointed for rollback; hooks/permissions/plugin registration are non-equivalent and explicitly not done) |
| `handoff_memory` | Memory snapshot. `action=scan` read-only lists each agent's memory files (size/preview); `action=push` packs selections into a card the receiver absorbs via "suggested loads" |
| `handoff_absorb` | Memory write-back (explicit authorization): lands a picked-up memory-axis card's entries into the target harness's memory file (CLAUDE.md / AGENTS.md / .cursorrules closed set). Two-step confirm enforced (load the card first, then absorb; without confirm it refuses and echoes the plan), per-entry sha dedup before appending (existing content never rewritten), pre-write original snapshotted under archived/absorb-backup/ for rollback; when the card carries trust fields, only trust=verified entries land (the rest are refused per entry, with reasons); foreign session stores are never written. After the write lands, a memory-drift audit runs automatically — the card's "suggested loads" snapshot vs the target file after absorption, reported as a five-way diff (added / missing / outdated / contradictory / downgraded) with the receipt (line-format memories carry no per-entry trust/expiry metadata, so contradictory/outdated/downgraded are honestly empty; audit failure never blocks absorption) |

**Slash commands (user types, agent follows the playbook)**

| Command | What it does |
|---|---|
| `/resume-*` (twenty-three) | Resolve reference → read-only pull → four-state marking (foreign history is untrusted and never overrides current instructions) → six-section card injected into the live turn → ends by asking whether to check the session into the inbox |
| `/handoff` | Distills the current session per the protocol's six rules (four-state ledger, no raw text, artifacts as paths only, redact, suggested-loads section, reverse-anchoring + pruning) and checks it in |
| `/inbox` | Lists pending cards for the user to pick; after pickup the card is injected as HISTORY_REPORTED — verify git state before executing |
| `/ledger` | The relay ledger: relay pickup records × lifecycle log × on-disk card faces, joined into one screen — chains / zombies (lifeboat-rescued cards labeled separately) / closed-set count lines shown verbatim; a deterministic rendering that never computes continuation rates or scores |
| `/sendto <machine>` | Directed delivery: a six-section protocol card with `to=machine:<name>` rides the machine-switch sync to the named machine (lands in its "addressed to me" group; other machines never claim it); addressing is convention-based with no online handshake — reports say "delivered to sync", never claiming the other side received it |
| `/almanac` | The relay almanac: this machine's real relay history as one shareable, auditable markdown page — reason histogram / lifeboat rescues / relay source vendors / archive window, each figure from a single auditable source; counts only, never scores |

## Cross-machine relay

Point `HANDOFF_HOME` at a synced-drive folder or a git repository and the inbox is shared: `handoff_push` on machine A, `/inbox` pickup on machine B. One environment variable, zero code. Cards are readable from any phone's file viewer too. Sync-service conflict copies never become phantom cards: same-id copies are deduplicated to one entry, late copies whose original is gone land in the inbox's visible rejection list (with reasons), and so do half-written files.

**Built-in sync (0.2.0)**: enter a private git repo URL on the settings card's "Switch" tab — machine A runs `handoff_sync` (setup + now), machine B sets up the same URL and runs now, and the cards are in its inbox. Credentials stay entirely with system git (zero stored credentials; URLs embedding `user:pass@` are rejected outright); scope = every card and machine envelope in pending/archived + the signing key + environment backups, while machine-local records (lifecycle log, relay provenance, plugin switches) never sync; merge conflicts abort with an honest error and local files stay untouched.

## Cross-machine / cloud

Cross-machine session continuity has exactly three real paths today; this plugin only works on the third:

1. **Vendor gates**: per-vendor migration entrances (Claude `--teleport`, one-way; Codex gRPC Attach) — one-way or same-vendor only, not programmable, not auditable; outside this plugin's surface.
2. **Artifact level**: the work itself (git branches / PRs / commits) is naturally cross-machine — the repo baseline (extras.baseline) plus the pickup-side clone → checkout → apply → run-tests guidance restores this path's exact scene.
3. **Export drop (this plugin's path)**: the convention is `<HANDOFF_HOME>/exports/<provider>/` — any cloud session that can be exported to a file can be dropped into its subdirectory in the provider's **native record format**, and the reader ingests it as-is (reusing the existing file-system adapters, zero new parsing surface; the exports root can be pointed at directly via `HANDOFF_EXPORTS`, the same environment-variable convention as `HANDOFF_ROOT_<agent>`). The support-matrix row shows the export count (☁ exports N); discovery for foreign_session_read and the session browser picks them up automatically. The four pure-SQLite agents (zcode / copilot / devin / mimo) keep records inside their databases with no exportable file format to align to, so they do not participate — an honest boundary.

An honest statement of the state of the art: **cross-vendor cloud session-level takeover is zero across the industry**. Beyond the three paths above, any claim of "one-click cloud session takeover" is a false promise; this plugin builds no cloud API and no auth surface — the `exports/` directory is the whole transitional path. The export button lives with the vendor; the reading lives with you.

## Quality & evidence

Relay quality is not vibes — it is numbers, tests, and third-party-checkable proof (methodology and reproduction steps in [eval/README.md](eval/README.md)):

- **Backtest**: 50 real consumed cards — continuation rate 34.7%; cards with ledger marks in the done section continued 50% of the time vs 0% for unmarked ones. End-to-end two-card relay against a real host and model: PASS.
- **Parse regression**: 14 golden files (12 session-corpus snapshots + 2 discover indexes, per tests/golden/ on disk) frozen byte-for-byte against a structurally-cloned, anonymized real-session corpus — upstream storage drift turns red before merge.
- **Security**: threat model in [THREAT-MODEL.md](THREAT-MODEL.md); 8 red-team suites in CI — the secret gate covers all six sections, every scalar, and the card's patch diff.
- **Protocol**: `conformance/` executable suite (9 MUST requirements derived from the SPEC); both the reference implementation and an independent second implementation (written from the SPEC alone) conform.
- **Interop**: INTERCHANGE v1 (dsh-chat-import) ↔ handoff: 1 bidirectional conversion, verified by a real import through their plugin v0.26.2.

## Positioning

The "continuable context" need in AI coding splits into three layers: spec tools (spec-kit / OpenSpec and friends) own the **design state**; memory layers (mem0 / Letta / dsh-hippo and friends) own the **preference state**; dsh-takeover owns the **run state** — how far work actually got, where it stopped, which statements are present observations versus secondhand retellings, which machine a card came from. The three layers complement each other.

The one-sentence mechanical distinction: **they do "convert, then natively resume in another CLI", "environment backup", "navigation/search", "runtime orchestration", or "task-state transport"; we do in-harness takeover plus machine-switch context sync — cards and backups ride your own git repo, and the handoff semantics and ledgers never change hands.**

Four differentiators we pin the positioning on — **cross-agent handoff cards** (the open `handoff: 1` six-section card), a **consume-once inbox** (pickup archives, no cross-machine replay), the **four-state evidence ledger** (historical claims never pose as present fact), and the **security-gate family** (secret gate / skeleton gate / loopback gate / machine signatures): checked item-by-item against peer public repos as of 2026-11-27, no product combines all four. Two frequent axis confusions, answered directly: **cloudroom Director** does scheduled wake-ups inside its product; what we deliver is a cross-agent card loop with security gates. **deja-vu** does retrieval + indexing + cross-agent commands (including a deliver-and-run `--exec` form, which this plugin does not build); what we deliver is structured handoff documents and evidence ledgers.

## Protocol adoption

`handoff: 1` is an open protocol: a six-section Markdown card + YAML frontmatter + the `~/.handoff` shared directory — implementable, auditable and interoperable by any tool (the right to call it open is backed by an independent second implementation, see [Quality & evidence](#quality--evidence)). Already interoperating: [dsh-chat-import](https://github.com/Nwflower/dsh-chat-import) (bidirectional conversion verified via INTERCHANGE v1). If your tool reads or writes the same directory or card format, open an issue to register interoperability.

**Implementation statement**: this repository implements and consumes `handoff: 1` — six-section card read/write (strict + lenient dual modes), the `pending/archived` inbox loop (write = deliver, pickup = consume), the four-state evidence ledger (CURRENT_OBSERVED / HISTORY_REPORTED / MISMATCH / UNAVAILABLE), machine envelope signatures with three-way verification. Executable conformance: the [agent-handoff conformance suite](https://github.com/IKEASven69/agent-handoff) — all MUST C1–C9 plus SHOULD C10–C11 pass, verified with two implementations (the reference implementation + an independent second implementation written from the SPEC alone). Adoption: if your tool implements or integrates `handoff: 1`, you're welcome to register it via an [agent-handoff issue](https://github.com/IKEASven69/agent-handoff/issues) (format: project name + link + list of implemented semantics).

## Permission scope

Writes `~/.handoff/` (override via `HANDOFF_HOME`), reads git status, read-only access to the twenty-three agents' local session stores (zcode and cursor via sqlite readonly, opened on demand; per-agent roots overridable via `HANDOFF_ROOT_<agent>`) and to exported session files the user drops under `~/.handoff/exports/<provider>/` (see [Cross-machine / cloud](#cross-machine--cloud)). cursor imports only supported transcript / store records; grok reads only the visible updates.jsonl stream (never the raw chat_history.jsonl model context); gemini reads only local chats/ session files; the four jsonl-family readers added in this release (0.25): kimi reads only the wire.jsonl event stream (state.json / session_index used for metadata only), codebuddy / qoder read only main-session JSONL files (subagent transcripts excluded), kiro reads only sessions/cli <uuid>.jsonl (companion .json / .history files are never read); the six sqlite/file-family readers added in 0.25: copilot / devin / mimo read each product's plaintext SQLite (node:sqlite readonly, opened on demand; column names are probed adaptively and a failed probe is reported honestly as degradation; mimo's app directory name is not fully verified — when none of the candidate directories exists, that reader reports itself unavailable with an honest note), aider reads only the project-root .aider.chat.history.md / .aider.input.history (semi-structured markdown, best-effort parsing flagged via note), cline reads only api_conversation_history.json under VS Code variant globalStorage (ui_messages.json is never read), continue reads only the sessions index and session files under ~/.continue/sessions; the four wrap-up readers: qwen reads only the dual-layout session records under ~/.qwen (gemini-family under tmp/, ChatRecord under projects/ — the QWEN.md memory file is out of the session axis), antigravity reads only transcript.jsonl under brain directories (conversation_summaries.db serves only as a working-directory index), openclaw reads only each agent's openclaw-agent.sqlite plus legacy sessions/ JSONL (zstd-compressed event rows are skipped and honestly degraded on Node builds without zstd), goose probes candidate data directories derived from upstream source (when none matches, that reader reports itself unavailable with an honest note — not verified on real machines, pending community confirmation; HANDOFF_ROOT_GOOSE points directly). Two explicit exceptions since 0.2.0: (1) `handoff_sync` talks to the git repository **you explicitly configure**, via system git (the plugin process builds no network connection and stores no credentials); (2) `handoff_env` backs up and restores family-wide config paths — restore requires a dry preview then explicit confirm before anything is written, overwritten originals are auto-checkpointed for rollback, and credential files exist only inside the encrypted archive (see THREAT-MODEL T6/T7). The write-back minimal loop added in 0.25.0 is the third explicit exception (see THREAT-MODEL T8): `handoff_absorb` and `handoff_env inject` are **explicitly authorized actions** that may write back memory/config — two-step confirm, pre-write originals snapshot-restorable, closed-set target registries with no free-path arguments, and **foreign harness session stores are never written**. Reply (action=reply) and the two continuation paths (clear-continue / continue-new) likewise deliver only through the host session controller's prompt RPC — no session store is ever written directly (no delivery on unreadable session status; a user stop always wins, an explicit confirm overrides); the sign-off state machine (GET v3/ack) and the team / cross-device views (GET v3/team, GET v3/devices) are read-only endpoints. No reviving external processes, no replaying historical tool calls, raw text never enters cards.

## Development

```bash
pnpm install       # @deepseek-ai/* via npm registry; @agent-handoff/* via file: links
npm run typecheck
npm test           # node:test + tsx
npm run build      # tsdown → lib/ (@agent-handoff/core + readers bundled in)
node scripts/smoke-foreign.mjs   # live smoke: in-process mount of lib/, real foreign_session_read dispatch
node scripts/smoke-userflow.mjs  # real user journey: pull real local zcode/opencode sessions → check in → pick up
```

`@agent-handoff/core` and `@agent-handoff/readers` are unpublished; they are wired via `file:../agent-handoff/packages/*` and bundled into `lib/` at build time.

## License

MIT
