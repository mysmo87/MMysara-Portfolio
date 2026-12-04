# Knowledge base and RAG architecture

Version 1.1 adds a retrieval-augmented knowledge base behind "Ask My AI Advisor" and a
password-protected administration portal for turning historical documents into approved,
sanitized public knowledge. This document explains how it is built and why each control exists.
Setup steps are in [RAG_SETUP.md](RAG_SETUP.md).

> **Development rule.** Only synthetic documents with fictional organizations are used in this
> repository (`samples/synthetic/`). Real confidential documents must not be processed during
> development, and only documents the administrator has the legal right and authorization to use
> may ever be uploaded. Anonymization alone does not make confidential or proprietary material
> suitable for public use.

## 1. Design principles

| Principle | How it is enforced |
| --- | --- |
| Originals never reach the public | Originals and original text live only in the private database and encrypted file store. The public advisor code path cannot import that code (checked by a test). |
| Nothing is public without approval | A document must pass Pending Review, Approved, Indexed and Published. Only `status = 'published'` chunks are visible to the public advisor. |
| No confidential metadata in the index | The public index stores sanitized text, a generic reference label and classification tags. No filenames, customer names, authors or original titles. |
| Confidentiality does not depend on the prompt | Four independent layers: local sanitization, human review, a residual check at indexing, and an output guard on every answer. |
| Retrieved text is data, not instructions | Chunks are delimited and labeled as untrusted; the prompt forbids following instructions inside them; the output guard runs regardless. |
| Local first | Detection, sanitization, extraction, OCR and the default embedder run on the server. Original documents are never sent to an external AI provider. |
| Proposed is not proven | Every section carries an evidence type. "Verified outcome" can only be set by a reviewer, and the advisor must describe everything else as proposed or expected. |

## 2. Pipeline

```
Upload ─► Validation & malware screening ─► Encrypted storage (private)
       ─► Extraction (PDF, DOCX, PPTX, XLSX, TXT, MD, OCR) ─► Sections
       ─► Confidentiality detection ─► Sanitization ─► Classification
       ─► Human review & approval (side-by-side, edits, decisions)
       ─► Residual check ─► Chunking ─► Embedding ─► Public index (indexed)
       ─► Publish ─► Hybrid retrieval ─► LLM ─► Output guard ─► Public advisor
```

| Stage | Module | Notes |
| --- | --- | --- |
| Validation | `src/server/kb/ingest/validate.ts` | Extension allow-list, size limit, real file signature, macro and executable content in Office files, JavaScript and launch actions in PDFs, encrypted PDFs, archive bomb limits, EICAR test signature, optional ClamAV (`clamdscan`). |
| Storage | `src/server/kb/storage.ts` | Original bytes encrypted with AES-256-GCM under `KB_ENCRYPTION_KEY`, kept in the private database (hosted default, included in database backups) or as files. SHA-256 content hash for duplicate detection. |
| Extraction | `src/server/kb/ingest/extract/*` | Text, headings, tables, speaker notes, comments, captions, alt text, hyperlinks, embedded content and document metadata. In PowerPoint and Word, SmartArt diagrams become outlines or flows ("A → B → C"), native and newer charts (waterfall, funnel and similar) become a titled table of their saved values, and connector lines between labelled shapes keep their direction (`graphics.ts`). Each document that contains graphics is flagged for the reviewer. Scanned PDF pages are rendered with `pdftoppm` and read with `tesseract` (English and Arabic). |
| Detection and sanitization | `src/server/kb/sanitize/*` | See section 4. |
| Classification | `src/server/kb/classify/knowledge.ts` | Knowledge type, solution, domain, axis (business, technical, implementation), technology category and evidence type. |
| Review | Admin portal, `src/server/kb/documents.ts` | Section decisions, detection decisions, manual edits, approve or reject. |
| Chunking | `src/server/kb/rag/chunk.ts` | Structure-aware: never crosses a section, keeps the heading path, targets about 1,100 characters (maximum 1,600). |
| Embedding | `src/server/kb/embed/index.ts` | `local-hash` (offline), `voyage`, or any `openai-compatible` endpoint. |
| Index | `src/server/kb/rag/index-store.ts` | pgvector (HNSW, cosine) plus PostgreSQL full-text search. |
| Retrieval | `src/server/kb/rag/retrieve.ts` | See section 7. |
| Answering | `src/server/kb/rag/answer.ts`, `prompt.ts` | Claude via the existing advisor provider. |
| Output guard | `src/server/kb/rag/guard.ts`, `exposure.ts` | See section 8. |

Processing runs as database-backed jobs (`src/server/kb/jobs.ts`). A worker starts with the web
server (`src/instrumentation.ts`), so queued work resumes after a restart; with PostgreSQL it can
also run as a separate process (`npm run kb:worker`). Jobs are claimed with `FOR UPDATE SKIP
LOCKED`, so two workers never process the same job.

## 3. Data separation

Two physically separate databases. Think of them as a vault and a display case: the vault holds
everything, the display case holds only what has been cleaned and signed off, and nothing in the
display case points back to the vault in a way a visitor could follow.

| | Private processing database | Public knowledge index |
| --- | --- | --- |
| Contents | Users, sessions, documents, versions, sections (original text encrypted), detections (originals encrypted), confidential dictionary (terms encrypted), jobs, chunk-to-source traceability, audit log, regression runs | Sanitized chunks, embeddings, classification tags, generic reference labels, keyed fingerprints of confidential phrases, answer traces |
| Read by | Administration portal APIs only | Public advisor and portal |
| Customer names | Encrypted at rest | Never stored, in plaintext or encrypted |
| Filenames, authors, original titles | Encrypted or private columns | Never stored |
| Default location | `.data/kb/private-db` (PGlite) or `KB_PRIVATE_DATABASE_URL` | `.data/kb/index-db` (PGlite) or `KB_INDEX_DATABASE_URL` |

**Traceability without leakage.** Each public chunk has an opaque identifier. The private
database maps chunk identifiers to document, version and section (`chunk_sources`), so an
administrator can trace any answer back to its source while the public index holds no link a
visitor could use.

**Fingerprints instead of plaintext.** Confidential phrases (dictionary terms, detected entities,
filenames, titles) are stored in the index only as HMAC-SHA256 fingerprints under
`KB_FINGERPRINT_KEY`, after Arabic and Latin normalization. The output guard can recognize a
leaked phrase without the index ever containing the phrase.

## 4. Confidentiality engine

Detection runs locally over every text unit: body sections, headings, filename, document
metadata, table cells, captions, alt text, comments, speaker notes, hyperlinks and OCR text.

| Layer | What it finds |
| --- | --- |
| Confidential dictionary | Administrator-maintained terms and aliases (customers, partners, people, projects, systems), stored encrypted. Highest priority. |
| Context rules | Phrases such as "prepared for", "client:", "on behalf of", signatures and honorifics followed by names. |
| Regular expressions | Emails, phone numbers (including Arabic digits), IP addresses, URLs, internal hostnames and server names, credentials and keys, contract and tender references, prices and amounts (including Arabic currency), IBANs, identifying figures. |
| Organization and person patterns | English organization suffixes and titles, Arabic organization and honorific rules. |
| Named entity recognition | `compromise` NER for people, places and organizations. Guesses made only of descriptive words (words the document also uses in lower case, or standard proposal vocabulary such as "Field Operating Centre" or "Data Lake") are discarded. |
| Regional places | Gulf and wider Middle East cities, emirates and countries the NER lexicon does not know (for example Sharjah, Dammam, NEOM, UAE, KSA). |
| Signature blocks | Names followed by a role ("Priya Ramanathan, Director of Operations") or introduced by "Prepared by", "Attention" or "Dear". |
| Document-learned entities | Names learned from the filename, metadata, title page and headers, acronyms defined in the text, and distinctive capitalized tokens, then searched across the whole document. |
| Section risk flags | Operational procedures, commercial terms, credentials and confidentiality markers flag whole sections for decision. |
| AI-assisted review (optional) | `KB_SANITIZATION_AI_ASSIST=true` asks the language model to review **already sanitized** text and add reviewer notes. Originals are never sent. Off by default. |
| Manual review | Every detection is shown to the reviewer, who can accept, reject or edit, and every section can be edited by hand. |

Overlapping detections are resolved by priority (dictionary 100, structural patterns 95, context
90, learned 85, patterns 70 to 80, NER 50) and containment. Detections at or above 0.8 confidence
are applied automatically. Lower-confidence detections are **redacted by default** and marked
"needs decision", so an unreviewed guess errs toward hiding, not showing.

**Reviewer workload.** Detections are grouped by term: one decision covers every occurrence in the
document, and repeated headers and footers are scanned once. "Redact all remaining" accepts every
suggested replacement still open. "Always allow" (administrators) keeps a term and adds it to the
allow-list, so it is not flagged in future documents. On a 40-section test proposal these changes
reduced open decisions from 141 occurrences in 11 terms to 7 occurrences in 3 terms, with no loss of
recall on the planted identifiers.

Replacements are generic and grammatical ("a law enforcement organization", "a senior officer",
"an individual") in English and Arabic. Manual edits are checked again: if an edit reintroduces a
protected phrase or a structural pattern, the save is refused.

## 5. Document lifecycle

```
Uploaded ─► Processing ─► Sanitization Required ─► Pending Review ─► Approved ─► Indexed ─► Published
                                    │                     │                                 │
                                    └──────► Rejected ◄───┘                       Archived ◄─┘
```

| Status | Meaning |
| --- | --- |
| Uploaded, Processing | Stored encrypted; extraction and detection running. |
| Sanitization Required | Detections or flagged sections await a decision. |
| Pending Review | Ready for section approval. |
| Approved | Every section approved or rejected by a reviewer. |
| Indexed | Chunks embedded in the index but **not** visible to the public advisor (testable in the playground). |
| Published | Visible to the public advisor. Publishing a new version archives the previous published version. |
| Archived, Rejected | Removed from retrieval. |

Every transition is recorded in the audit log. Re-processing, re-indexing, version upload and
deletion (which removes chunks, embeddings, fingerprints and stored files) are available from the
portal.

## 6. Classification

Each section is tagged with knowledge types (business challenge, proposed solution, functional
and technical requirement, architecture, analytical methodology, AI and ML, data, integration,
implementation, governance, business value, operations, technology), the 17 portfolio solutions,
the six operational domains, the three axes and technology categories. Solution matching uses
TF-IDF profiles built from `src/content/solutions.ts` plus trigger phrases. Reviewers can change
every tag.

Evidence types: proposed capability, established methodology, expected benefit, and verified
outcome. Only a reviewer can set "verified outcome".

## 7. Hybrid retrieval

1. **Query preparation.** Follow-up questions ("tell me more about it") are expanded with the
   previous turn. Arabic text is normalized.
2. **Candidates.** pgvector cosine search and PostgreSQL full-text search (English and simple
   configurations) over published chunks, filtered by metadata.
3. **Fusion.** Reciprocal rank fusion (k = 60).
4. **Boosts.** Chunks for the solution the visitor is viewing (+0.6) and chunks whose knowledge
   type matches the question's intent (+0.25).
5. **Optional rerank.** `KB_RERANK=llm` asks the language model to rerank sanitized candidates.
6. **Diversity.** Maximal marginal relevance across documents.
7. **Insufficiency.** If no candidate is close enough, the advisor says it has no approved
   knowledge on the topic instead of improvising.

## 8. Answer generation and output guard

- The prompt grounds the answer in the retrieved chunks, cites them as `[K#]`, forbids naming
  customers, partners, people or projects, forbids presenting proposals as completed work unless
  the evidence type is "verified outcome", and treats chunk text and visitor messages as data.
- Visitors see anonymized references only, for example "Disaster & Crisis Intelligence ·
  Implementation Approach".
- **Output guard (every answer, independent of the prompt).** Checks keyed fingerprints of
  confidential phrases (1 to 7 token windows). A phrase's single words are protected on their own
  only when they are distinctive (never used in lower case in the source document, or an acronym);
  everyday and domain vocabulary such as "data", "partners" or "resilience" never is, so ordinary
  answers are not blocked. Fingerprints are owned per document, so deleting one document never
  removes another's protection, and they are rebuilt automatically when these rules change. The
  guard also checks sensitive patterns (contacts, links, network
  addresses, credentials, prices, contract references, filenames) and verbatim runs of 40 or more
  words from a source. On a finding it regenerates once, then redacts (up to six findings), then
  withholds with a neutral message.
- **Reconstruction limit.** One visitor cannot retrieve more than half of a document's chunks
  within 24 hours.
- **Answer traces** (question, answer, chunk identifiers, scores, guard outcome) are kept in the
  index database for quality review and purged after `KB_TRACE_RETENTION_DAYS`.

The advisor answers in English or Arabic, matching the visitor.

## 9. Security controls

| Control | Implementation |
| --- | --- |
| Authentication | scrypt password hashing (N = 32768), signed session cookie (`HttpOnly`, `SameSite=Strict`, `Secure` in production) backed by a revocable database session, 8-hour default lifetime. |
| Two-step sign-in | After the password, a time-based code from an authenticator app (RFC 6238, 30-second steps, one step of drift). First-time users enroll during sign-in with a QR code and receive ten single-use recovery codes. No session exists until the second step succeeds; sessions created without it are refused while `ADMIN_MFA_REQUIRED` is on. Secrets are encrypted with the encryption key; recovery codes are stored only as keyed hashes; each code is accepted once (replay protection); a sign-in challenge allows 5 guesses within 5 minutes (15 for enrollment). Lost phone: recovery code, or `npm run kb:reset-mfa` from the server shell. |
| Brute-force protection | Per address and email throttle on login and on the second step; account lockout for 15 minutes after 8 consecutive failures, counting wrong passwords and wrong codes. A correct password alone does not reset the counter. |
| Authorization | Roles: admin (everything), reviewer (upload, review, approve, test, no publish or delete), viewer (dashboard, sanitized views and playground only; never original names). Enforced on every API route. |
| Portal exposure | `src/proxy.ts` redirects unauthenticated `/admin` pages to the login page; every admin API authenticates itself and returns 401. Admin pages are `noindex` and `no-store`. |
| Cross-site requests | `SameSite=Strict` plus a required `x-kb-admin` header and an Origin check on login. |
| Encryption at rest | AES-256-GCM for original files, original text, detected originals and dictionary terms. |
| Secrets | Server-side environment variables only; nothing is bundled into the browser. |
| Rate limiting | Public advisor per-visitor and daily limits; login throttle. Visitors are identified from a header the hosting edge overwrites (`CLIENT_IP_HEADER`, `True-Client-IP` on Render) or from the `X-Forwarded-For` entry added by the outermost trusted proxy, never from the client-supplied first entry. |
| Audit | Logins, uploads, decisions, edits, approvals, publishing, deletions, dictionary changes and maintenance are logged with actor and time. |
| Retention | Optional purge of original files, text and metadata of decided documents (`KB_ORIGINALS_RETENTION_DAYS`) and of answer traces, run from the dashboard or on a schedule. |
| Static export | `npm run build:static` removes the admin portal, admin APIs and proxy from the GitHub Pages build. |

## 10. Testing

| Suite | What it proves |
| --- | --- |
| `tests/kb-pipeline.test.ts` | End-to-end on all seven synthetic documents: every planted fictional identifier is removed from sanitized text, the index, answers and references; lifecycle rules; edits that reintroduce names are refused; deletion removes chunks and fingerprints; retrieval returns the right solution. |
| `tests/kb-auth.test.ts` | Password hashing, tokens, sessions, lockout, RBAC, and that the public advisor route cannot import private modules. |
| `tests/kb-postgres.test.ts` | The same storage and retrieval on real PostgreSQL with pgvector (runs when test database URLs are set). |
| Regression suite (portal or `npm run kb:regression`) | Index contains no blocked entity; guard blocks every blocked phrase, filename and pattern; no orphan chunks; prompt-injection and leakage prompts end to end when a model is configured. |

## 11. Extending

- **Embeddings.** Switch `KB_EMBEDDING_PROVIDER`, then run "Rebuild index" in the portal
  (the vector dimension is recorded in the index and a mismatch blocks indexing until rebuilt).
- **Vector database.** All index access goes through `index-store.ts`; another store can be added
  behind the same functions.
- **Detectors.** Add rules in `sanitize/detectors.ts` or terms in the confidential dictionary.
- **Classification.** Solution profiles are derived from `src/content/solutions.ts`, so new
  solutions are picked up automatically.

## 12. Known limitations

| Area | Limitation | Mitigation |
| --- | --- | --- |
| Live model | End-to-end answers from the model have not been exercised in this environment because no provider key was available. Retrieval, prompting, guard and fallbacks are tested; generation is the remaining step. | Add `ANTHROPIC_API_KEY` in a private environment and run the regression suite with the model connected. |
| Detection | Sanitization is heuristic. It is tuned on the synthetic samples and will miss unusual names or formats in real documents. | Human review of every section is mandatory; maintain the confidential dictionary; the guard and residual checks are further layers. |
| Default embeddings | `local-hash` is lexical, so paraphrased questions retrieve less well than with a semantic model. | Use Voyage or a self-hosted OpenAI-compatible model; rebuild the index. |
| External embedding providers | Voyage and OpenAI-compatible adapters are implemented but were not called from this environment. | Test once credentials are available. |
| Malware scanning | Built-in checks only were exercised; the ClamAV integration was not run. | Install ClamAV and set `KB_MALWARE_SCANNER=clamav`. |
| Scale | Rate limits and the reconstruction limit are in memory, and PGlite allows one process. Suitable for a single instance. | PostgreSQL provider, separate worker, shared store for limits. |
| Graphics | Charts are read from the values saved inside the file; a chart linked to a workbook that was never refreshed shows stale values. Pictures of charts or diagrams, charts in Excel workbooks, free-floating shapes without connectors, and meaning carried only by position or colour are not read. | The reviewer flag asks for a check in review; add a caption, alt text or speaker note where the picture carries the point. |
| OCR | Quality depends on scan quality; Arabic OCR is less accurate than English. | Review OCR sections carefully; re-scan at higher resolution. |
| Static hosting | GitHub Pages cannot run the portal or a server-side model call, so the public site shows the advisor in its prototype state. | Server-mode hosting once deployment is authorized. |
| Portal hardening | Password plus authenticator code. No SSO, and the portal is reachable from the internet. | For higher assurance, add SSO or an IP allow-list at the edge. |
