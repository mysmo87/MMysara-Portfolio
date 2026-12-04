# Knowledge base setup

How to run the knowledge base, the administration portal and the retrieval-augmented AI Advisor.
Architecture and controls are described in [RAG_ARCHITECTURE.md](RAG_ARCHITECTURE.md).

> The knowledge base needs **server mode** (`npm run build` and `npm run start`, or `npm run dev`).
> The GitHub Pages build is static: it excludes the portal and keeps the advisor in its prototype
> state. Do not deploy server mode publicly without explicit authorization.

## 1. Requirements

| Requirement | Needed for | Install (Debian or Ubuntu) |
| --- | --- | --- |
| Node.js 20.9 or later (22 recommended) | Everything | |
| `tesseract-ocr`, `tesseract-ocr-ara` | OCR of scanned PDFs (English and Arabic) | `sudo apt-get install tesseract-ocr tesseract-ocr-ara` |
| `poppler-utils` (`pdftoppm`) | Rendering scanned pages for OCR | `sudo apt-get install poppler-utils` |
| PostgreSQL 15+ with pgvector | Optional; production database provider | `sudo apt-get install postgresql postgresql-16-pgvector` |
| ClamAV (`clamdscan`) | Optional; malware scanning in addition to built-in checks | `sudo apt-get install clamav-daemon` |

Without OCR tools, scanned pages are skipped with a warning. Without PostgreSQL, the embedded
PGlite database (PostgreSQL with pgvector, compiled to WebAssembly) is used automatically.

## 2. Quick start (embedded database)

```bash
npm install
cp .env.example .env.local
npm run kb:keys                         # prints three random keys: paste them into the empty
                                        # KB_ENCRYPTION_KEY, KB_FINGERPRINT_KEY and
                                        # ADMIN_SESSION_SECRET lines of .env.local
KB_NEW_USER_PASSWORD='choose-a-long-passphrase' \
  npm run kb:create-user -- --email you@example.com --name "Your Name" --role admin
npm run dev
```

Create users before starting the server: the embedded database allows one process at a time.
Open `http://localhost:3000/admin`, sign in, and upload the synthetic documents from
`samples/synthetic/` (regenerate them with `npm run kb:samples`).

Data is stored under `KB_DATA_DIR` (default `.data/kb`, ignored by git):
`private-db/`, `index-db/` and `originals/` (encrypted files).

**Back up the three keys securely.** Losing `KB_ENCRYPTION_KEY` makes stored originals and the
dictionary unreadable. Changing `KB_FINGERPRINT_KEY` requires re-indexing. Changing
`ADMIN_SESSION_SECRET` signs everyone out.

## 3. Production database (PostgreSQL)

Use two separate databases, ideally with separate roles, so the public index can never read the
private store.

```sql
CREATE ROLE kb LOGIN PASSWORD 'change-me';
CREATE DATABASE kb_private OWNER kb;
CREATE DATABASE kb_index OWNER kb;
\c kb_index
CREATE EXTENSION IF NOT EXISTS vector;
```

```bash
KB_DATABASE_PROVIDER=postgres
KB_PRIVATE_DATABASE_URL=postgres://kb:change-me@db-host:5432/kb_private
KB_INDEX_DATABASE_URL=postgres://kb:change-me@db-host:5432/kb_index
```

Tables are created when the server starts. Encrypted originals are stored in the private
database by default with PostgreSQL, so the web server keeps no files. The ingestion worker runs
inside the web server; to run it as its own process instead, set `KB_INPROCESS_WORKER=false` on
the web server and run:

```bash
npm run kb:worker
```

Enable encryption at rest and TLS on the database host as well; the application already encrypts
originals and dictionary terms itself.

## 3a. Hosting with Docker

The repository includes a production `Dockerfile` (Node.js 22, OCR tools, non-root user) and a
Render Blueprint (`render.yaml`). See [DEPLOY_RENDER.md](DEPLOY_RENDER.md) for the step-by-step
staging deployment. `GET /api/health` reports `ok` or `degraded` for the hosting platform's health
check. `SITE_URL` and `SITE_INDEXABLE` are applied when pages are pre-rendered, so changing them
requires a rebuild.

## 4. Connect the language model

```bash
ADVISOR_PROVIDER=anthropic
ANTHROPIC_API_KEY=...            # server only, never committed
ADVISOR_MODEL=claude-opus-5-5
```

The public advisor becomes live when a provider is configured **and** at least one document is
published (or approved site content exists). Without a key, retrieval still works in the testing
playground and the public advisor stays in its labeled prototype state. Answers are never
simulated.

Only sanitized, approved text is sent to the model. Original documents are never sent. Before
enabling `KB_SANITIZATION_AI_ASSIST` or `KB_RERANK=llm`, confirm the provider's data processing
terms are acceptable for sanitized material.

## 5. Embeddings

| Provider | Setting | Notes |
| --- | --- | --- |
| Local hash (default) | `KB_EMBEDDING_PROVIDER=local-hash` | Offline, no data leaves the server, works for English and Arabic. Lexical rather than semantic, so paraphrased questions match less well. |
| Voyage AI | `KB_EMBEDDING_PROVIDER=voyage`, `VOYAGE_API_KEY`, optional `KB_EMBEDDING_MODEL` (default `voyage-3.5`) | Semantic, multilingual. Sends sanitized chunks and questions to the provider. |
| OpenAI-compatible | `KB_EMBEDDING_PROVIDER=openai-compatible`, `KB_EMBEDDING_URL`, `KB_EMBEDDING_MODEL`, `KB_EMBEDDING_DIMENSIONS`, optional `KB_EMBEDDING_API_KEY` | Any `/embeddings` endpoint, including a self-hosted model server, which keeps data local. |

After changing the provider, model or dimensions, open the dashboard and run **Rebuild index for
new embedding model**, which recreates the index table and re-indexes approved documents.
Indexing is refused until the index matches the configuration.

## 6. Everyday workflow

1. **Dictionary.** Add customer, partner, people, project and system names under
   *Confidential dictionary* before uploading. Terms are encrypted.
2. **Upload.** Drag and drop up to 20 files (PDF, DOCX, PPTX, XLSX, TXT, MD) and pick a category.
3. **Review.** Open each document. Compare original and sanitized text side by side, decide every
   highlighted detection, edit sanitized text where needed, check tags and evidence type, then
   approve or reject each section. SmartArt, charts and connector lines in PowerPoint and Word
   appear as their own sections (an outline, a flow or a table of chart values); the document
   flag says how many were read, so compare them with the original slide or page.
4. **Approve and index.** Approve the document, then index it. Test it in the *Testing
   playground* with the "indexed" scope before anything is public.
5. **Publish.** Publish to make it available to the public advisor. Archive to withdraw it.
6. **Regression.** Run the regression suite after every change to the dictionary or published
   content.

## 7. Roles

| Role | Can |
| --- | --- |
| admin | Everything, including publishing, deletion, dictionary changes, audit log and maintenance |
| reviewer | Upload, review, edit, approve, index, use the playground, run regression tests |
| viewer | Dashboard, sanitized views and playground; never sees original names or the audit log |

Create additional users with `npm run kb:create-user -- --role reviewer` (password from
`KB_NEW_USER_PASSWORD` so it never appears in shell history).

## 8. Tests

```bash
npm run typecheck
npm run lint
npm test                    # unit, pipeline and auth tests on synthetic documents (PGlite)
npm run kb:regression       # confidentiality regression against the configured knowledge base
```

PostgreSQL integration test:

```bash
KB_TEST_PRIVATE_URL=postgres://kb:pass@localhost:5432/kb_private_test \
KB_TEST_INDEX_URL=postgres://kb:pass@localhost:5432/kb_index_test \
npx vitest run tests/kb-postgres.test.ts
```

**Use dedicated test databases only: the test drops and recreates the knowledge base tables.**
The vector extension must already exist in the index test database.
`npm run kb:regression` exits non-zero on any failure, so it can gate a deployment pipeline.
Set `KB_REGRESSION_USE_LLM=false` to skip the end-to-end prompt-injection checks that call the
model.

## 9. Environment variables

All are read on the server only.

| Variable | Default | Purpose |
| --- | --- | --- |
| `KB_ENCRYPTION_KEY` | required | AES-256-GCM key for originals, original text and dictionary (32 bytes, base64) |
| `KB_FINGERPRINT_KEY` | required | HMAC key for confidential phrase fingerprints (32 bytes, base64) |
| `ADMIN_SESSION_SECRET` | required | Signs portal session cookies (32 bytes, base64) |
| `ADMIN_SESSION_HOURS` | `8` | Session lifetime |
| `ADMIN_COOKIE_INSECURE` | `false` | Only for local HTTP testing of a production build |
| `ADMIN_MFA_REQUIRED` | `true` | Two-step sign-in with an authenticator app; `false` only for local development |
| `ADMIN_MFA_ISSUER` | `MM Knowledge Base` | Name shown in the authenticator app |
| `CLIENT_IP_HEADER` | empty | Header the hosting edge overwrites with the visitor address (`true-client-ip` on Render) |
| `TRUSTED_PROXY_HOPS` | `1` | Without that header: which `X-Forwarded-For` entry to use, counted from the right |
| `KB_DATABASE_PROVIDER` | `pglite` | `pglite` or `postgres` |
| `KB_DATA_DIR` | `.data/kb` | Embedded databases and encrypted originals |
| `KB_PRIVATE_DATABASE_URL` | empty | Private database (postgres provider) |
| `KB_INDEX_DATABASE_URL` | empty | Public index database with pgvector (postgres provider) |
| `KB_ORIGINALS_STORAGE` | `database` with postgres, `filesystem` with pglite | Where encrypted originals are kept |
| `KB_INPROCESS_WORKER` | `true` | Ingestion worker inside the web server; `false` with a separate `npm run kb:worker` |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`, `ADMIN_BOOTSTRAP_NAME` | empty | First administrator on a hosted deployment (created only if no user exists; remove the password afterwards) |
| `KB_EMBEDDING_PROVIDER` | `local-hash` | `local-hash`, `voyage` or `openai-compatible` |
| `KB_EMBEDDING_MODEL` | provider default | Embedding model name |
| `KB_EMBEDDING_DIMENSIONS` | `512` local, `1024` others | Vector size |
| `KB_EMBEDDING_URL` | empty | Endpoint for `openai-compatible` |
| `KB_EMBEDDING_API_KEY`, `VOYAGE_API_KEY` | empty | Embedding provider key |
| `KB_MAX_UPLOAD_MB` | `25` | Per-file limit |
| `KB_MAX_FILES_PER_UPLOAD` | `20` | Files per upload request |
| `KB_MAX_REQUEST_MB` | `60` | Largest upload request; reading stops as soon as it is exceeded, and the portal sends bigger selections in batches |
| `KB_OCR_ENABLED` | `true` | OCR for scanned PDF pages |
| `KB_OCR_LANGUAGES` | `eng+ara` | Tesseract languages |
| `KB_OCR_MAX_PAGES` | `30` | OCR page limit per document |
| `KB_MALWARE_SCANNER` | `builtin` | `builtin` or `clamav` |
| `KB_SANITIZATION_AI_ASSIST` | `false` | Model review of already sanitized text |
| `KB_RERANK` | `none` | `none` or `llm` |
| `KB_ORIGINALS_RETENTION_DAYS` | empty (keep) | Purge original files, text and metadata of decided documents this many days after their last change (run **Apply retention policy** on the dashboard, or schedule it) |
| `KB_TRACE_RETENTION_DAYS` | `90` | Purge answer traces |
| `ADVISOR_PROVIDER`, `ANTHROPIC_API_KEY`, `ADVISOR_*` | see README | Language model used by the advisor |

## 10. Hosting checklist (before any authorized deployment)

- [ ] HTTPS only; `ADMIN_COOKIE_INSECURE` unset.
- [ ] `ADMIN_MFA_REQUIRED` left at `true`; every portal user has set up an authenticator and stored recovery codes.
- [ ] `CLIENT_IP_HEADER` (or `TRUSTED_PROXY_HOPS`) matches the hosting edge, so rate limits cannot be bypassed with forged headers.
- [ ] Keys stored in the host's secret manager, backed up, never in the repository.
- [ ] PostgreSQL provider with separate private and index databases, encrypted and backed up.
- [ ] Portal restricted further at the network edge if possible (VPN, IP allow-list or SSO).
- [ ] ClamAV enabled.
- [ ] Retention policy set and **Apply retention policy** scheduled or run regularly.
- [ ] A shared store (for example Redis) for rate limits and the reconstruction limit if more
      than one instance runs.
- [ ] Regression suite passing with the model connected.
- [ ] Only documents you are authorized to use; no confidential customer information in the
      knowledge base.
