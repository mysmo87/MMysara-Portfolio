/**
 * Two physically separate databases:
 *
 * PRIVATE: originals (encrypted), extracted sections, detections, the
 * confidential dictionary, users, sessions, jobs, audit log and traces.
 * Only the administration portal and the ingestion worker use it.
 *
 * INDEX: approved, sanitized chunks with embeddings, plus keyed fingerprints
 * of confidential phrases. This is the only store the public AI Advisor reads.
 * It never contains original names, filenames or document metadata.
 */

export const privateMigrations: string[] = [
  `
  CREATE TABLE admin_users (
    id text PRIMARY KEY,
    email text NOT NULL UNIQUE,
    name text NOT NULL,
    role text NOT NULL CHECK (role IN ('admin', 'reviewer', 'viewer')),
    password_hash text NOT NULL,
    active boolean NOT NULL DEFAULT true,
    failed_attempts int NOT NULL DEFAULT 0,
    locked_until timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_login_at timestamptz
  );
  CREATE TABLE admin_sessions (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    client_hash text
  );
  CREATE TABLE documents (
    id text PRIMARY KEY,
    family_id text NOT NULL,
    version int NOT NULL,
    status text NOT NULL,
    category text NOT NULL,
    original_name_enc text NOT NULL,
    mime text NOT NULL,
    size_bytes int NOT NULL,
    sha256 text NOT NULL,
    storage_key text,
    public_label text NOT NULL DEFAULT '',
    uploaded_by text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,
    approved_at timestamptz,
    approved_by text,
    published_at timestamptz,
    published_by text,
    error text,
    flags jsonb NOT NULL DEFAULT '[]',
    metadata_enc text,
    sanitized_metadata jsonb NOT NULL DEFAULT '{}',
    ocr_used boolean NOT NULL DEFAULT false,
    originals_purged_at timestamptz,
    summary jsonb NOT NULL DEFAULT '{}'
  );
  CREATE INDEX documents_family_idx ON documents (family_id);
  CREATE INDEX documents_status_idx ON documents (status);
  CREATE TABLE sections (
    id text PRIMARY KEY,
    document_id text NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    ordinal int NOT NULL,
    kind text NOT NULL,
    path_enc text,
    sanitized_path text NOT NULL DEFAULT '',
    original_enc text,
    sanitized_text text NOT NULL,
    edited boolean NOT NULL DEFAULT false,
    decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending', 'approved', 'rejected')),
    knowledge_types text[] NOT NULL DEFAULT '{}',
    solutions text[] NOT NULL DEFAULT '{}',
    domains text[] NOT NULL DEFAULT '{}',
    axes text[] NOT NULL DEFAULT '{}',
    technologies text[] NOT NULL DEFAULT '{}',
    evidence_type text NOT NULL DEFAULT 'proposed_capability',
    risk text NOT NULL DEFAULT 'none',
    review_notes jsonb NOT NULL DEFAULT '[]',
    reviewed_by text,
    reviewed_at timestamptz
  );
  CREATE INDEX sections_document_idx ON sections (document_id, ordinal);
  CREATE TABLE detections (
    id text PRIMARY KEY,
    document_id text NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    section_id text REFERENCES sections(id) ON DELETE CASCADE,
    location text NOT NULL,
    category text NOT NULL,
    detector text NOT NULL,
    original_enc text NOT NULL,
    fingerprint text NOT NULL,
    replacement text NOT NULL,
    confidence real NOT NULL,
    status text NOT NULL CHECK (status IN ('auto_applied', 'needs_decision', 'accepted', 'rejected')),
    start_offset int,
    end_offset int,
    created_at timestamptz NOT NULL DEFAULT now(),
    decided_by text,
    decided_at timestamptz
  );
  CREATE INDEX detections_document_idx ON detections (document_id);
  CREATE TABLE dictionary_entries (
    id text PRIMARY KEY,
    term_enc text NOT NULL,
    aliases_enc text NOT NULL,
    category text NOT NULL,
    replacement text NOT NULL,
    active boolean NOT NULL DEFAULT true,
    notes text NOT NULL DEFAULT '',
    created_by text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE jobs (
    id text PRIMARY KEY,
    type text NOT NULL,
    document_id text,
    status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'done', 'failed')),
    attempts int NOT NULL DEFAULT 0,
    error text,
    created_at timestamptz NOT NULL DEFAULT now(),
    started_at timestamptz,
    finished_at timestamptz
  );
  CREATE INDEX jobs_status_idx ON jobs (status, created_at);
  CREATE TABLE chunk_sources (
    chunk_id text NOT NULL,
    section_id text NOT NULL,
    document_id text NOT NULL,
    PRIMARY KEY (chunk_id, section_id)
  );
  CREATE INDEX chunk_sources_document_idx ON chunk_sources (document_id);
  CREATE TABLE audit_log (
    id text PRIMARY KEY,
    at timestamptz NOT NULL DEFAULT now(),
    actor_id text,
    actor_email text,
    role text,
    action text NOT NULL,
    target_type text,
    target_id text,
    details jsonb NOT NULL DEFAULT '{}',
    client_hash text
  );
  CREATE INDEX audit_log_at_idx ON audit_log (at);
  CREATE TABLE regression_runs (
    id text PRIMARY KEY,
    at timestamptz NOT NULL DEFAULT now(),
    actor_email text,
    passed int NOT NULL,
    failed int NOT NULL,
    results jsonb NOT NULL
  );
  `,
  // Encrypted originals kept in the private database, so the web server holds
  // no state on disk and database backups include them.
  `
  CREATE TABLE original_files (
    key text PRIMARY KEY,
    data text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  `,
  // Two-step sign-in: authenticator secrets (encrypted), single-use recovery
  // codes (keyed hashes), short-lived sign-in challenges, and a flag that
  // marks sessions created after a verified second step.
  `
  ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_secret text;
  ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_enabled_at timestamptz;
  ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_last_step bigint;
  ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS mfa boolean NOT NULL DEFAULT false;
  CREATE TABLE IF NOT EXISTS admin_recovery_codes (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    code_hash text NOT NULL,
    used_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS admin_recovery_codes_user_idx ON admin_recovery_codes (user_id);
  CREATE TABLE IF NOT EXISTS admin_login_challenges (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    purpose text NOT NULL CHECK (purpose IN ('verify', 'enroll')),
    secret text,
    attempts int NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    consumed_at timestamptz,
    client_hash text
  );
  CREATE INDEX IF NOT EXISTS admin_login_challenges_user_idx ON admin_login_challenges (user_id);
  `,
];

export function indexMigrations(dimensions: number): string[] {
  return [
    `
    CREATE EXTENSION IF NOT EXISTS vector;
    CREATE TABLE index_meta (key text PRIMARY KEY, value text NOT NULL);
    CREATE TABLE kb_chunks (
      id text PRIMARY KEY,
      document_id text NOT NULL,
      version int NOT NULL,
      ordinal int NOT NULL,
      text text NOT NULL,
      section_path text NOT NULL DEFAULT '',
      public_reference text NOT NULL,
      document_type text NOT NULL,
      domains text[] NOT NULL DEFAULT '{}',
      solutions text[] NOT NULL DEFAULT '{}',
      technology_categories text[] NOT NULL DEFAULT '{}',
      knowledge_types text[] NOT NULL DEFAULT '{}',
      classification text[] NOT NULL DEFAULT '{}',
      evidence_type text NOT NULL,
      approval_status text NOT NULL DEFAULT 'approved',
      status text NOT NULL CHECK (status IN ('indexed', 'published')),
      embedding vector(${dimensions}) NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      tsv tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', text), 'A')
        || setweight(to_tsvector('english', public_reference || ' ' || section_path), 'B')
        || to_tsvector('simple', text)
      ) STORED
    );
    CREATE INDEX kb_chunks_embedding_idx ON kb_chunks USING hnsw (embedding vector_cosine_ops);
    CREATE INDEX kb_chunks_tsv_idx ON kb_chunks USING gin (tsv);
    CREATE INDEX kb_chunks_status_idx ON kb_chunks (status);
    CREATE INDEX kb_chunks_document_idx ON kb_chunks (document_id);
    CREATE TABLE sensitive_fingerprints (
      hash text PRIMARY KEY,
      kind text NOT NULL,
      document_id text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    -- Visitor questions, the chunk ids used and the output-protection result.
    -- Contains no confidential document content.
    CREATE TABLE answer_traces (
      id text PRIMARY KEY,
      at timestamptz NOT NULL DEFAULT now(),
      channel text NOT NULL,
      question text NOT NULL,
      answer text,
      chunk_ids text[] NOT NULL DEFAULT '{}',
      scores jsonb NOT NULL DEFAULT '[]',
      insufficient boolean NOT NULL DEFAULT false,
      guard jsonb NOT NULL DEFAULT '{}',
      rating text,
      rated_by text,
      client_hash text
    );
      CREATE INDEX answer_traces_at_idx ON answer_traces (at);
    `,
    // A phrase can belong to several documents: ownership is per document,
    // so deleting one document never removes another document's protection.
    `
    ALTER TABLE sensitive_fingerprints ADD COLUMN IF NOT EXISTS owner text NOT NULL DEFAULT '';
    UPDATE sensitive_fingerprints SET owner = coalesce(document_id, kind);
    ALTER TABLE sensitive_fingerprints DROP CONSTRAINT IF EXISTS sensitive_fingerprints_pkey;
    CREATE UNIQUE INDEX IF NOT EXISTS sensitive_fingerprints_hash_owner ON sensitive_fingerprints (hash, owner);
    CREATE INDEX IF NOT EXISTS sensitive_fingerprints_hash ON sensitive_fingerprints (hash);
    `,
  ];
}
