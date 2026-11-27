<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## NODEV52 project rules
- Monorepo: web React at root (`src/`), Flutter in `mobile/`, portable domain in `backend/`, shared versioned contracts in `contracts/v1`, docs/ADRs in `docs/` — one codebase, per-platform folders (owner decision, ADR-002).
- Backend logic goes through ports/adapters with standard SQL so Lovable Cloud can be swapped later (ADR-001).
- Phase 0 learning screens remain prototypes; `/panel` is the dedicated no-signup staff entry and `/administracion` is the authenticated private console. `/materias` reads the real published catalog filtered by student level and canonical school year before localization, so translated names cannot change grouping.
- Per-subject training scope/warning lives in `subject_scope_config` (staff-only, audited), never in AI-teacher contracts or as a visible subject label — keeps scope independent of contracts and publication.
- The academic catalog is open-ended (`backend/curriculum/catalog.ts`): the owner-approved 163-subject library is the base and subjects can be added later with unique level-prefixed codes; never hard-code a fixed total. The older 15/385/425 map and `research.ts` bundle are deprecated historical artefacts, not a constraint.
- Alternative academic documents are preserved as versioned originals; the offline standard-library Python preparer rebuilds the oversized extraction in the system temporary directory. The pure reference-library module selects advisory country/learner context, excludes operational contracts and grading, and never automatically maps library-local IDs into the canonical catalog — reproducible documentary ingestion must not change enrollment or institutional rules.
- Store catalog provenance in `subject_source_references` and match explicit country scopes through the shared pure source-country module; a single legacy source pointer cannot represent national provenance safely.
- Account-type corrections run only through `complete_onboarding` before student registration; student insert triggers lock and finalize the creator profile so incomplete registrations remain recoverable without changing settled accounts.
- Catalog names use versioned portable pt-BR labels and country-scoped editorial aliases, never national equivalences; paginate open-ended catalog reads to avoid silent truncation.
- Subject selections use an enrollment port and an authenticated, level-checked database adapter, separate from payment entitlements, so choosing a subject never grants paid AI access.
- Editorial writes use guarded SQL RPCs requiring a protected staff role and aal2; immutable published subjects are revised by copying dependent academic records into a new draft version, preserving stable-key selections and audit history.
- Study-program choices and weekly workload calculations live in provider-free contracts and backend/clients modules, separate from subscriptions and entitlements, so planning a rhythm cannot grant paid access.
- Commercial tariffs are versioned rows in `commercial_tariffs` (published rows immutable, changes logged in `tariff_changes`) read via `tariff_current`; clients never hard-code prices, and accepted prices live immutably in `subscription_contracts` written only by a verified payment adapter.
- Student tasks/history are Local First: encrypted on-device (web AES-GCM+PBKDF2 in IndexedDB, Flutter AES-GCM with Keychain/Keystore key), never stored in Cloud.
- AI teachers call the model only through a provider port with a Lovable AI Gateway adapter (server-side); keeps the provider swappable per ADR-001.
- AI-teacher access is decided only by the `ai_session` SQL orchestrator (enrollment, level, active subscription or staff test mode); conversation text stays encrypted on device and the server logs only metadata and safety signals.
- Mandatory assessment cadence and diagnostic scope live in pure `backend/evaluation/schedule.ts`; the server picks the assessment kind and blocks the AI classroom while one is due, so students can never skip or choose them.
- Assessment aid is set server-side only (AI hints recorded on the assessment; adult aid accepted only from an active guardian account), never from a student checkbox.
- Voice (speech-to-text and country-accented speech) goes through server routes `/api/public/voice-*` that verify the bearer and student access before calling the gateway.
- Sync servers store only checkpoint hashes (sync_checkpoints) and revocable devices; record content never leaves the device unencrypted, keeping Local First and minimal cloud duplication.
- Administrative capabilities live in protected admin_access rows alongside user_roles; every administrative RPC requires current enabled access and aal2, so revocation and least privilege apply to direct API calls as well as the UI.
- Administrative exports require a recorded owner approval and deliver only minimized audit metadata once; evaluation reviews preserve immutable results until a separately approved correction protocol exists, preventing unsupported grade changes.
- AI providers are rows in ai_providers (one default; a teacher agent may pin its own provider/model) resolved by resolveProvider in src/lib/ai-teacher/provider-config.server.ts; API keys entered in the panel are AES-GCM encrypted server-side with PROVIDER_KEYS_ENCRYPTION_KEY into service-role-only ai_provider_keys, so no client can read them. The legacy admin_provider_config row only holds the global pause and fallback. Voice stays on the built-in gateway.
- MCP tools live in src/lib/mcp with OAuth client-claim verification and caller-scoped RLS; the Vite plugin owns public-prefix transport/metadata routes so private publication does not block discovery and no administrative or Local First content is exposed.
- OAuth returns use a canonical local-path validator and a public post-social-login callback so every sign-in method preserves the consent authorization without permitting external redirects.
- Browser agent tools register in the owning panel with useWebMCP and static telemetry, exposing only visible aggregate state and authorized navigation so ordinary controls, MFA and permissions remain authoritative.
- AI-teacher agents and their subject/country/level assignments live in ai_teacher_agents/ai_teacher_assignments, resolved by pure backend/ai-teacher/agents.ts inside runClassroom (web and mobile); agent text is appended after base NODEV52 rules so configuration can never override safety or subject limits.

- The classroom injects the subject's published contract (else latest filled draft) into teacher instructions after base rules, so contracts guide teaching without overriding safety.
- Payment providers (Stripe, Mercado Pago) are rows in payment_providers with AES-GCM-encrypted keys in service-role-only payment_provider_keys, chosen per country at checkout; orders are priced server-side by quoteBundle and become subscription_contracts only after confirmOrder re-reads the payment from the provider, so providers can be swapped from the panel without code and URLs are never trusted.
- Full-access test accounts live in superuser_access (no client writes) and are honoured only by SQL (is_superuser in ai_session/select_student_subject) and server checks, so the grant cannot be forged from the browser.
- School subjects are filtered by exact year using the stable-key suffix in both SQL (subject_matches_grade) and src/lib/academia/levelSubjects.ts, so web, mobile and server apply one rule.
- Early-primary lesson sequences are versioned portable data in backend/curriculum with identical Flutter asset copies checked by tests; interactive observations stay in encrypted classroom memory and server-resolved subject context, never assessment scores, so provider changes preserve the child's work.
