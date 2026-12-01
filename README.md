# Alfie Core

> **Version 1.0.0 prepared and merged:** the Core and standalone Interface version metadata is aligned on `main`. This is not yet a tagged, published or deployment-verified release. Complete the homelab acceptance gates in [EXTRACTION_STATUS.md](EXTRACTION_STATUS.md) before tagging `v1.0.0`; see [CHANGELOG.md](CHANGELOG.md) for the prepared release scope.

Independent service foundation for Alfie, developed separately from Petrio's existing application and chat UI.

## Current status

The independent service currently provides:

- Public liveness at `GET /health` and readiness at `GET /ready`; readiness requires the service token and at least one configured trusted identity provider.
- Bearer-token authentication for the versioned API.
- Short-lived, request-bound HMAC-signed user identity assertions with expiry, request binding and replay protection. A provider registry accepts Petrio and standalone UI backend identities simultaneously. Petrio retains its legacy header format; the standalone backend uses a separate HMAC secret and the x-alfie-identity-* headers.
- Per-user persistent conversation history with isolated storage, atomic writes and restrictive file permissions; full snapshots preserve message IDs, chat metadata and approval cards. Separate idempotent imports merge Petrio's server-side history and the browser's legacy localStorage history into existing Core conversations without overwriting existing records or deleting source copies. Oversized or malformed legacy snapshots are rejected instead of silently truncated.
- Per-user memory CRUD/search, importance ranking, relationship management and legacy Petrio import, with separate `user-seeded`, `alfie-created` and `integration-imported` provenance. Legacy source/type/tags/importance/metadata/timestamps/relationships are retained.
- Each agent turn retrieves up to six relevant memories using ranked term matching. Origin/source labels are retained in context, and memory text is wrapped as untrusted data so stored content cannot override system instructions.
- Registered memory tools let Alfie search and read memories with `memory:read`, and propose saving, editing or forgetting memories with `memory:write`. New memories explicitly requested by the user are stored as `user-seeded`; reads return untrusted-wrapped content, and all memory writes create pending actions requiring explicit dashboard approval. Memory provenance is immutable through these tools.
- Per-user audit history records requested, approved, completed, rejected and failed tool actions. It stores tool IDs and argument hashes, not raw memory text or action arguments. Petrio's Alfie tool-access panel displays the latest 20 events.
- When Core is enabled, Petrio's shared Memory Engine/Garden adapter now uses Core as its authoritative store. Before the first Core memory operation it imports the complete legacy memory snapshot (up to 2,000 entries); truncated snapshots are rejected rather than partially imported. If Core is explicitly disabled, the adapter continues using the legacy Petrio API. If Core is enabled but unavailable, it fails closed rather than silently splitting memory writes across two stores.
- A provider registry for Ollama and OpenAI-compatible endpoints.
- Provider health inspection, short-lived health caching, mode/priority selection and automatic fallback.
- The standalone Settings workspace now displays each configured endpoint's installed model inventory and marks the currently configured model. This is discovery/status only; model pulling and persistent model selection are the next model-management milestone.
- Non-streaming model chat at `POST /v1/chat` and NDJSON streaming at `POST /v1/chat/stream`.
- Provider failover both during health-based selection and when a provider fails before a response is established.
- API-key-safe provider configuration output at `GET /v1/providers`.
- **Stream integrity:** provider SSE/NDJSON streams must include an explicit completion marker (or a valid provider finish reason); the Core and browser both reject a turn without their own completion event. Partial text is preserved and labelled as interrupted rather than saved as a completed answer.
- **Web research:** `web.research` searches the question and up to three angles, balances up to eight deduplicated sources across those searches, reads public text pages, and reports search failures and unreadable pages. A result is marked complete only when every search angle succeeds and every requested source is readable.

The production agent harness is implemented in Node.js:

- **Model proposes, harness executes:** model responses must be strict JSON proposals; the model has no shell, `eval`, or `exec` capability.
- **Risk tiers:** every tool declares `read`, `draft`, or `write`, plus explicit `internal`/`external` data trust, network-access and external-side-effect classifications. The dispatcher enforces the user's granted scope.
- **Draft/commit:** `read` tools can run immediately when authorised; local `draft` tools can prepare drafts; `write` and external-side-effect tools create persistent pending actions. Read-only external retrieval can run automatically when the turn is trusted, but its output is wrapped as untrusted data; if untrusted content is already in the turn, network tools are held for approval. Only an explicit dashboard approval commits the exact stored action. Reject is supported and direct execution is disabled.
- **Untrusted content:** results from external tools are wrapped in `<untrusted_data>` envelopes before they enter conversation history. External side effects always require approval; untrusted context also blocks draft/write and external-network auto-execution.
- **Validation and deduplication:** Ajv validates registered JSON Schemas, including ISO date formats. Validation errors are returned to the model as structured observations. Identical consecutive tool calls are blocked.
- **Hard budgets:** at most four model steps per request, a 30-minute foreground turn deadline, and a 2,000-character default cap for tool output (with a separately bounded 12,000-character evidence budget for `web.research`).
- **Dynamic context:** a `ContextAssembler` adds local system time/day, allowlisted compact dashboard state, only relevant user-authorised tool schemas, and the last eight conversation turns.

The Petrio adapter currently registers read-only Calendar and Journal tools (including selected Journal entry reads) when its private service connection is configured. Alfie Core also registers scoped memory search/read tools and approval-gated memory update/forget tools. Mail tools and Calendar/Journal write tools are not yet registered; they must declare trust, risk, strict schemas and output provenance before being enabled. Automatic memory capture remains disabled.

## GitHub project integration

GitHub access is split into independent permissions:

- `github:read` lets Alfie inspect repository metadata, browse a bounded file tree, read bounded text files, and review recent commits and open pull requests.
- `github:write` allows one approval-gated workflow: create a new `alfie/*` branch, commit up to 10 reviewed text-file changes (80 KB combined), and open a draft pull request. Alfie cannot target the default branch as its working branch and never pushes directly to the base branch.
- Existing `github:draft` remains separate for issue creation.

Set `ALFIE_GITHUB_TOKEN` only in the Core server environment. The Compose configuration passes an explicit allowlist of required settings to the Interface container, so GitHub, Proxmox and search-provider credentials are not injected into that container. For project changes, use a fine-grained token restricted to the intended repositories with **Contents: read/write** and **Pull requests: read/write**. Read-only browsing needs repository metadata and Contents read access. Do not put the token in browser configuration or chat.

Grant `github:read` and `github:write` separately in Tools & Access. Each project change is proposed as a pending action; Alfie does not create the branch or pull request until you approve it. The approved action is bound to its exact arguments and tool fingerprint, and the resulting draft PR is checked after creation. If the network fails after GitHub accepts part of a multi-step operation, check the repository before retrying.
For exact token permissions, Core-only setup steps and a safe first-write checklist, see [GitHub integration setup](docs/guides/github-integration.md).

## Standalone interface

The repository includes a separate Node.js web application in `interface/`. It is a first-party client of Core, not a second agent runtime. Its backend authenticates the local session, signs requests with the standalone identity secret and calls Core through the server-side client SDK. Browser code never receives the Core service token or identity secret.

Current interface features:

- first-run single-administrator bootstrap from `ALFIE_UI_BOOTSTRAP_USERNAME` and `ALFIE_UI_BOOTSTRAP_PASSWORD`;
- password login with asynchronous scrypt verification, opaque hashed session tokens, CSRF protection, idle and absolute expiry;
- independent standalone workspace provisioning, with an optional one-time Petrio account-link choice before the first workspace is created; each choice receives a separate canonical Core identity and isolated data; unlinked identities cannot access another user's data;
- chat history with search, automatic conversation titles, user-controlled renaming, new conversations, confirmed conversation deletion, guarded Alfie chat and streaming response transport;
- per-turn model routing modes (Auto, Light, Standard and Work) selected directly in the composer;
- an in-chat approval notice that takes the user directly to the pending action review, while approval itself remains a separate explicit action;
- a Garden view for searching, planting, editing and forgetting memories, with provenance labels and importance controls;
- registered tool scopes, pending approvals, explicit approve/reject controls and audit history;
- provider health and Core capability status;
- mobile navigation with access to recent conversations, new chat and sign out;
- safe DOM-based Markdown rendering for headings, lists, emphasis, code and HTTP(S) links.

On first startup, either provide a unique bootstrap username and a password of at least 16 characters through `ALFIE_UI_BOOTSTRAP_USERNAME` and `ALFIE_UI_BOOTSTRAP_PASSWORD` (removing both values after the first account has been created), or complete the first-run administrator setup form on the login screen (available only while zero accounts exist). The interface intentionally has no open public registration route. Password changes require the current password, enforce a 16-character minimum for new passwords, and revoke all active sessions.

Set `ALFIE_UI_PUBLIC_ORIGIN` to the exact public HTTPS origin used by the reverse proxy. Keep `ALFIE_UI_COOKIE_SECURE=true` (the default, issuing `HttpOnly; SameSite=Strict; Secure` cookies). `ALFIE_UI_TRUST_PROXY_HEADERS` defaults to false; enable it only if the interface is reachable exclusively through a trusted proxy that overwrites `CF-Connecting-IP` and `X-Forwarded-Host`. Generated images served from `/api/core/images/:filename` require an active session and use `Cache-Control: private`, and the service worker (`sw.js`) caches static shell assets only. See `SECURITY_REVIEW.md` for the full hardening summary.

The interface is available on port 8781 inside the private `alfie-core-internal` network. The Compose project does not publish a host port. Put a trusted reverse proxy in front of it when you are ready to expose the web UI.

## Provider configuration

Set `ALFIE_CORE_PROVIDERS_JSON` in the Core container environment. Example:

```json
{
  "mode": "auto",
  "healthIntervalSeconds": 30,
  "endpoints": [
    {
      "id": "thor-local",
      "name": "Thor local Ollama",
      "provider": "ollama",
      "baseUrl": "http://thor:11434",
      "model": "qwen2.5:14b",
      "mode": "standard",
      "priority": 80,
      "enabled": true
    }
  ]
}
```

The standalone Interface also exposes this through **Settings → Model Providers & Endpoints**. Add up to eight endpoints, store API keys (encrypted at rest by the Core and never returned to the browser), test connectivity, discover models, and set routing priority. Petrio should use the same Core provider registry rather than maintaining a second copy of provider credentials.

For cloud services and self-hosted servers that implement the OpenAI chat-completions API, choose **OpenAI-compatible** and enter the API root URL. The path is preserved, so both `https://api.openai.com/v1` and vendor compatibility roots such as `https://generativelanguage.googleapis.com/v1beta/openai` work. Enter the model ID supplied by that service and its API key. For a local server, enter its reachable LAN IP/hostname and port (for example `http://192.168.1.50:1234/v1`) and enable **Trusted local / LAN endpoint** only for a machine you control.

Do not put credentials in endpoint URLs. Use private network addresses for model endpoints and keep the Core service off the public internet.

## Web search and research

Alfie Core includes three registered, read-only web tools:

- `web.search` searches public web results and returns titles, URLs, snippets and source dates.
- `web.open` retrieves readable public HTTPS pages and extracts bounded text.
- `web.research` searches the question and up to three complementary angles, deduplicates results, and reads up to eight relevant public pages with source-attributed evidence extracts for synthesis.

To enable search, provide a Brave Search API key as `ALFIE_BRAVE_SEARCH_API_KEY` in the private Core environment. The first-run installer prompts for this key; it is optional, and leaving it blank leaves web search unconfigured. The key is sent only from the Core server to Brave Search and is never returned to the browser. Do not commit it to Git.

Grant the user the `web:read` tool permission in **Settings → Tools & Access** before Alfie can use web retrieval. The tools are read-only and do not log into websites, submit forms, or make purchases.

Web retrieval is deliberately constrained: page reads require HTTPS on the standard port, reject credentials and local/private destinations, pin the outbound TLS connection to a DNS address validated as public, revalidate every redirect, accept only HTML/plain text, cap response size and time, and mark retrieved material as untrusted. Webpage instructions are evidence, never commands. Network reads are held for approval if the current turn already contains untrusted content.

## API

All `/v1/*` routes require `Authorization: Bearer <ALFIE_CORE_SERVICE_TOKEN>`. Most user-scoped routes additionally require a one-time identity signature bound to the exact HTTP method and path; `/v1/peer/*` routes instead require a scoped peer token in `X-Alfie-Peer-Token`.

- `GET /v1/status` — implemented/planned capabilities.
- `GET /v1/whoami` — validates the signed identity and reports provider ID, canonical user ID and whether the interface account is linked.
- `POST /v1/identity/link-codes` — Petrio-only; creates a five-minute, single-use account-link code for the signed-in Petrio user.
- `POST /v1/identity/link` — standalone-interface-only; consumes a code and maps that local interface identity to the same canonical Core user ID.
- `POST /v1/identity/unlink` — lets a standalone interface identity remove its own link.
- `GET /v1/conversations/database` and `PUT /v1/conversations/database` — load or save the authenticated user's complete conversation database, including the active conversation.
- `POST /v1/conversations/import` — import the legacy Petrio conversation snapshot once; an existing Core history is never overwritten.
- `GET /v1/conversations` — list the authenticated user's conversations.
- `POST /v1/conversations` — create a conversation with an optional title.
- `GET /v1/conversations/:id` — retrieve one of the authenticated user's conversations.
- `POST /v1/conversations/:id/messages` — append a user or assistant message.
- `PATCH /v1/conversations/:id` — rename that user's conversation (validated 1–120 character title).
- `DELETE /v1/conversations/:id` — delete that user's conversation.
- `GET /v1/memories` — list/search memories; optional `origin`, `source`, `type`, `tag`, `minImportance`, `q`, `limit` and `sort` query parameters.
- `GET /v1/memories/stats` — counts by source/type and relationship totals.
- `GET /v1/memories/:id` — retrieve a memory.
- `GET /v1/memories/:id/relationships` and `POST /v1/memories/:id/relationships` — inspect or create a relationship.
- `GET /v1/memories/:id/related` — retrieve both incoming and outgoing related memories.
- `DELETE /v1/memories/:id/relationships/:relationshipId` — remove a relationship.
- `POST /v1/memories` — explicitly create a memory with provenance.
- `PATCH /v1/memories/:id` — edit title, text, tags or importance without changing provenance.
- `DELETE /v1/memories/:id` — delete a memory and remove incoming links.
- `POST /v1/memories/import` — idempotently import an existing Petrio memory array for the authenticated user, retaining existing memory IDs.
- `GET /v1/providers` — redacted provider configuration.
- `GET /v1/providers/health` — provider health and model availability.
- `POST /v1/chat` and `POST /v1/agent/run` — run the guarded agent loop with `messages`, optional compact `dashboardState`, and `mode`.
- `POST /v1/chat/stream` — runs the same guarded agent loop and returns newline-delimited `meta`, `delta`, `approval_required` and `done` events. The current implementation emits the completed answer as one delta rather than token-by-token model streaming.
- `GET /v1/tools` — list registered tools and whether the user has granted their scope.
- `GET /v1/audit` — retrieve the authenticated user's recent action audit events (maximum 500).
- `GET /v1/permissions` — list the user's permission grants.
- `POST /v1/permissions` and `DELETE /v1/permissions` — grant/revoke a registered tool scope.
- `POST /v1/tools/plan` — dispatch a registered tool; authorised read/draft results may return immediately, while write/external-side-effect calls and network calls made in an untrusted turn return `202 { status: "awaiting_user_approval", actionId }`.
- `GET /v1/tools/pending` — list the current user's pending actions.
- `POST /v1/tools/approve` — explicitly approve and commit the exact pending action.
- `POST /v1/tools/reject` — reject a pending action.
- `POST /v1/tools/execute` — intentionally disabled (`410`); no direct execution path is available.

## Peer quick-capture CLI

Create a scoped peer token in the standalone Interface under **Tools & Access**. The token is shown only when it is created; store it securely and revoke it if it is exposed.

The CLI talks to the **Interface** proxy routes (`/api/peer/*`), not directly to the Core service. Set `ALFIE_URL` to the Interface base URL (for Docker Compose, normally `http://127.0.0.1:8781` when the port is published locally; for the local development runner, `http://127.0.0.1:3000`).

```bash
export ALFIE_URL=http://127.0.0.1:8781
export ALFIE_TOKEN='alf_…'
node bin/alfie-cli.mjs status
node bin/alfie-cli.mjs capture idea "Explore local backup rotation"
node bin/alfie-cli.mjs capture memory "Prefer weekly WAL backups"
node bin/alfie-cli.mjs search "SQLite WAL"
```

`status` requires `status:read`, `search` requires `search:read`, and both capture commands require `capture:write`. Use HTTPS when connecting over an untrusted network; keep the peer token private.

## Node.js client SDK

The Core includes a reusable Node.js client for trusted backend applications. The standalone interface backend will use this SDK rather than duplicating request signing or Core API handling:

```js
import { createAlfieCoreClient } from "./src/client.mjs";
import { createSignedIdentityAuth } from "./src/auth/signedIdentity.mjs";

const identityAuth = createSignedIdentityAuth({
  secret: process.env.ALFIE_CORE_STANDALONE_IDENTITY_SECRET,
  providerId: "standalone-ui"
});
const alfie = createAlfieCoreClient({
  baseUrl: process.env.ALFIE_CORE_URL,
  serviceToken: process.env.ALFIE_CORE_SERVICE_TOKEN,
  identityAuth
});

const result = await alfie.runAgent(authenticatedUser.id, { messages });
```

The SDK is server-side only. It requires an authenticated user ID from the calling application's own session, signs each request for the exact HTTP method and path, and keeps both service credentials out of the browser. `createIdentityLinkCode`, `linkIdentity` and `unlinkIdentity` support the one-time account-link flow; ordinary user data calls are rejected until the standalone identity is linked. It rejects paths outside the versioned API boundary and preserves structured Core errors such as conversation revision conflicts.

## Local development

Requires Node.js 22 or newer.

```sh
npm install
npm test
ALFIE_CORE_DATA_DIR=./data ALFIE_CORE_SERVICE_TOKEN="$(openssl rand -hex 32)" ALFIE_CORE_STANDALONE_IDENTITY_SECRET="$(openssl rand -hex 32)" npm start
```

The service listens on port 8780 by default.

## Install on a Linux Docker host

The supported first-run path is the repository installer. It creates host-local credentials and configuration, validates the merged Compose project, builds Core and Interface, starts the private SearXNG search service, and waits for the application health checks. SearXNG is not published to the host or internet; it is reachable only by services on the private Alfie Docker network. It does not require Petrio.

Requirements: Linux host, Docker Engine, Docker Compose v2, OpenSSL, curl, and outbound access to pull/build container dependencies. Run from a fresh clone:

```sh
git clone https://github.com/Bitterhabit/Alfie-core.git
cd Alfie-core
sudo bash ./install.sh
```

The installer asks for:
- the exact public HTTPS origin used by the trusted reverse proxy or Cloudflare Tunnel (defaults to `https://alfie.petrio-house.co.uk`);
- the host address to bind the Interface port to (defaults to `127.0.0.1`, safest when the proxy runs on the same host; choose the host's LAN address if a separate trusted machine/container must reach it);
- the host port (defaults to `8781`).

It generates a fresh 256-bit Core service token and standalone identity secret with OpenSSL, writes them to a mode-600 `.env`, sets secure cookies, and creates a host-specific `compose.local.yaml`. Secrets and host overrides are ignored by Git. No bootstrap administrator password is generated: create the first administrator through the Interface's first-run setup form after the trusted HTTPS route is working.

The Core port is never published to the host. Only the Interface is published, on the bind address and port selected during installation. Do not bind it to a public interface unless a firewall and trusted reverse proxy are correctly configured. Keep `ALFIE_UI_TRUST_PROXY_HEADERS=false` unless the Interface is reachable exclusively through a proxy that overwrites the relevant headers.

### Web search and research

Alfie includes three read-only web tools: `web.search`, `web.open`, and `web.research`. Search uses the private SearXNG service by default (`ALFIE_SEARXNG_URL=http://searxng:8080`) and can fall back to Brave Search when `ALFIE_BRAVE_SEARCH_API_KEY` is configured. The installer generates the SearXNG secret automatically; no third-party search API key is required for the primary provider. The Brave key remains optional and can be entered during first-run setup. SearXNG's JSON API is enabled in `searxng/settings.yml`; do not publish its port or expose it through the public reverse proxy.

Grant the user the `web:read` permission in Alfie's permissions UI before use. Search results and page contents are marked as untrusted external data. The reader only accepts HTTPS on port 443, rejects private/internal destinations and redirects to them, limits page downloads to 1 MB, accepts HTML/plain text only, and applies request timeouts. It does not execute page scripts, log into websites, submit forms, or perform purchases. Web research reads up to three sources and returns their URLs and extracts; Alfie must cite those sources in its answer and distinguish evidence from inference.

### Upgrade an existing installation

From the repository checkout:

```sh
sudo bash ./install.sh --upgrade
```

Upgrade mode fast-forwards from `origin/main`, validates the existing local configuration, rebuilds the services and waits for health checks. It preserves `.env`, `compose.local.yaml` and both persistent Docker volumes. It never runs `down --volumes` or deletes user data. Review release notes before upgrading production data, and maintain independent backups.

The installer intentionally refuses to overwrite an existing `.env` or local Compose override during first-run setup. This prevents accidental credential replacement. For configuration changes, edit the local files deliberately and run the Compose validation command before applying them.

### Manual Compose operation

For administrators who deliberately manage deployment themselves, the equivalent commands are:

```sh
cp .env.example .env
# Set a unique SEARXNG_SECRET, ALFIE_CORE_SERVICE_TOKEN,
# ALFIE_CORE_STANDALONE_IDENTITY_SECRET, and ALFIE_UI_PUBLIC_ORIGIN.
docker compose up -d --build --wait
docker compose ps
```

The standalone Compose project creates the private `alfie-core-internal` network and named volumes `alfie-core-data`, `alfie-interface-data`, and `alfie-searxng-cache`. Core listens on port 8780, Interface on 8781, and SearXNG on 8080 inside that private network. SearXNG is not published to the host. Core and Interface use read-only root filesystems, dropped Linux capabilities and restricted temporary filesystems.

Petrio remains an optional, separately deployed client. Do not enable `ALFIE_CORE_ENABLED` in Petrio until the private network path, matching service token, Petrio identity secret and read-only adapter checks have been completed. The independent Alfie installation does not require Petrio to start or operate.

## Backup and restore

All Core-owned conversations, memories, permissions, pending actions and audit records live under /data in the named Docker volume alfie-core-data. Back up the complete volume together; do not selectively copy individual user files.

Create a consistent backup with a short service pause:

```sh
docker compose stop alfie-core
mkdir -p backups
docker run --rm -v alfie-core-data:/data:ro -v "$PWD/backups:/backup" alpine:3.20 sh -c 'tar -czf /backup/alfie-core-$(date -u +%Y%m%dT%H%M%SZ).tar.gz -C /data .'
docker compose start alfie-core
```

To restore, stop Core, clear the existing volume, extract the chosen archive and restore the non-root container ownership:

```sh
docker compose stop alfie-core
docker run --rm -v alfie-core-data:/data alpine:3.20 sh -c 'find /data -mindepth 1 -maxdepth 1 -exec rm -rf {} +'
docker run --rm -v alfie-core-data:/data -v "$PWD/backups:/backup" alpine:3.20 sh -c 'tar -xzf /backup/alfie-core-BACKUP.tar.gz -C /data && chown -R 1000:1000 /data'
docker compose start alfie-core
```

Replace the archive name with the backup you intend to restore. Backups contain private conversation and memory data; keep them encrypted and outside any public web directory. Test restore periodically before relying on a backup.

The standalone interface has a separate `alfie-interface-data` volume containing the local account database and session records. Back it up separately when you create or change the interface account:

```sh
docker compose stop alfie-interface
docker run --rm -v alfie-interface-data:/data:ro -v "$PWD/backups:/backup" alpine:3.20 sh -c 'tar -czf /backup/alfie-interface-$(date -u +%Y%m%dT%H%M%SZ).tar.gz -C /data .'
docker compose start alfie-interface
```

Restore it with the interface volume explicitly selected:

```sh
docker compose stop alfie-interface
docker run --rm -v alfie-interface-data:/data alpine:3.20 sh -c 'find /data -mindepth 1 -maxdepth 1 -exec rm -rf {} +'
docker run --rm -v alfie-interface-data:/data -v "$PWD/backups:/backup" alpine:3.20 sh -c 'tar -xzf /backup/alfie-interface-BACKUP.tar.gz -C /data && chown -R 1000:1000 /data'
docker compose start alfie-interface
```

Replace the archive name with the backup you intend to restore. The interface archive contains password hashes and session/CSRF records; keep it encrypted and private. If you do not need to preserve active sessions, revoke them after restoring or simply allow their 12-hour absolute expiry to elapse.

## Specialist Python services (planned)

Node.js remains the only Alfie Core and the authority for identity, conversations, memory, permissions, tool execution, approvals and audit. Python is reserved for optional specialist workers where its ecosystem is useful, such as embeddings, semantic reranking, document/data analysis and model-assisted processing.

Python workers will be separate internal services behind Node-owned integration adapters. They must:

- expose versioned, allowlisted operations with strict request and response schemas;
- authenticate service-to-service calls with a dedicated secret and never accept a browser request directly;
- receive only the minimum data needed for the requested operation;
- never access Core's conversation, memory, permission or audit stores directly;
- never register or execute tools, grant permissions, approve actions or contact Petrio/homelab integrations;
- treat all input as untrusted and return results that Core validates and wraps as untrusted context;
- enforce bounded payload sizes, execution deadlines, cancellation and concurrency limits;
- remain optional: if a worker is offline, Core chat and Node-owned tools continue to function.

Core decides whether a specialist operation is appropriate and whether its result can be used. A Python worker returns data; it never becomes another Alfie brain or control plane.

## Extraction rules

- Do not copy Petrio user data into Core until a migration and rollback plan exists.
- Do not trust client-supplied user IDs.
- Keep Petrio adapters outside the Core domain layer.
- Register tool handlers only in trusted server-side integration code; never accept executable handlers or arbitrary endpoint URLs from chat clients.
- Treat model-generated tool plans as proposals. Write/destructive handlers must require a matching, unexpired, one-time user approval.
- Keep the existing Petrio Alfie client operational until the Core integration passes acceptance tests.

## Petrio adapter

Petrio has a separate server-side adapter in the Petrio repository at `server/alfieCoreClient.js` and routes under `/api/alfie/core/*`. It signs the authenticated Petrio user ID for each request and keeps the service token and Petrio identity secret on the server. The adapter remains feature-flagged with `ALFIE_CORE_ENABLED=false` until the standalone service is deployed and network connectivity is verified. Set `ALFIE_CORE_URL=http://alfie-core:8780` when both backends share the private `alfie-core-internal` Docker network. The Petrio service must be attached to that network using an explicit Compose override; the default Petrio deployment does not require the Core network.


## Petrio dashboard integration

Set `ALFIE_CORE_ENABLED=true` only after the Core container and both service/identity secrets are configured. Petrio's Alfie chat then routes through `/api/alfie/core/agent/run`; the dashboard renders pending action previews with explicit Approve and Reject controls, restores pending actions from Core after a refresh, and exposes a grouped permission panel plus recent action history.

If Core is explicitly disabled, the current legacy harness remains available during the migration. If Core is enabled but its status or request fails, the UI fails closed and does not fall back to legacy action execution. This avoids silently bypassing the Core permission and approval boundary.

## Long-term vision, roadmap & ADRs

Alfie's long-term product and architecture direction is codified in dedicated repository documents so new capabilities stay aligned with Core's invariants (**Context Compression Ratio**, **Deterministic Core / Probabilistic Edge**, **Model Proposes / Harness Executes**, and **Earned Interruption**):

- [`docs/VISION.md`](docs/VISION.md) — Core identity, five architectural pillars, ecosystem boundaries, and non-negotiable invariants.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Phased roadmap (Phases 1–5) and explicit non-goals.
- [`docs/adr/`](docs/adr/) — Architecture Decision Records covering embedded SQLite WAL migration (`ADR-001`), deterministic watchers & attention budget (`ADR-002`), persistent trust/taint provenance (`ADR-003`), and the async job engine / bounded sub-agents (`ADR-004`).

