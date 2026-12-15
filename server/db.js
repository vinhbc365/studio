import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

mkdirSync(dirname(config.database.path), { recursive: true });

export const db = new DatabaseSync(config.database.path);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    csrf_token TEXT NOT NULL,
    username TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS oauth_states (
    state TEXT PRIMARY KEY,
    platform TEXT NOT NULL,
    code_verifier TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS platform_connections (
    platform TEXT PRIMARY KEY,
    account_id TEXT,
    account_name TEXT,
    selected_target_id TEXT,
    selected_target_name TEXT,
    access_token_enc TEXT NOT NULL,
    refresh_token_enc TEXT,
    target_token_enc TEXT,
    scopes TEXT,
    token_expires_at TEXT,
    metadata_json TEXT,
    connected_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY,
    original_name TEXT NOT NULL,
    storage_driver TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    checksum_sha256 TEXT NOT NULL,
    duration_sec REAL,
    width INTEGER,
    height INTEGER,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    deleted_at TEXT
  );

  CREATE TABLE IF NOT EXISTS publish_batches (
    id TEXT PRIMARY KEY,
    video_id TEXT NOT NULL REFERENCES videos(id),
    common_title TEXT NOT NULL,
    common_caption TEXT NOT NULL,
    common_tags TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS publish_jobs (
    id TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL REFERENCES publish_batches(id),
    video_id TEXT NOT NULL REFERENCES videos(id),
    platform TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    payload_json TEXT NOT NULL,
    status TEXT NOT NULL,
    remote_post_id TEXT,
    remote_post_url TEXT,
    error_category TEXT,
    error_code TEXT,
    error_message TEXT,
    error_hint TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_jobs_status ON publish_jobs(status);
  CREATE INDEX IF NOT EXISTS idx_jobs_batch ON publish_jobs(batch_id);
  CREATE INDEX IF NOT EXISTS idx_videos_expires ON videos(expires_at);
`);

export function nowIso() {
  return new Date().toISOString();
}

export function addHoursIso(hours) {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

export function addMinutesIso(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}
