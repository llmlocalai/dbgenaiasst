// Server-only Postgres access (Neon serverless driver). Tables are created on first use.
import { neon } from '@neondatabase/serverless';

let ready: Promise<void> | null = null;
export function sql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return neon(url);
}
export function ensureSchema() {
  if (!ready) {
    const q = sql();
    ready = (async () => {
      await q`CREATE TABLE IF NOT EXISTS dbg_learner_state (
        sync_id text PRIMARY KEY,
        state jsonb NOT NULL,
        updated_at bigint NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS dbg_learner_event (
        id text PRIMARY KEY,
        sync_id text NOT NULL,
        at bigint NOT NULL,
        type text NOT NULL,
        ref text,
        payload jsonb,
        received_at timestamptz NOT NULL DEFAULT now()
      )`;
      await q`CREATE INDEX IF NOT EXISTS dbg_learner_event_sync_at ON dbg_learner_event (sync_id, at)`;
      // One row per answered item, graded on the server against the content answer key.
      await q`CREATE TABLE IF NOT EXISTS dbg_answer_attempt (
        id text PRIMARY KEY,
        sync_id text NOT NULL,
        at bigint NOT NULL,
        item_id text NOT NULL,
        domain text NOT NULL,
        task text NOT NULL,
        source text NOT NULL,
        mock_id text,
        picks jsonb NOT NULL,
        correct jsonb NOT NULL,
        ok boolean NOT NULL,
        ms integer,
        received_at timestamptz NOT NULL DEFAULT now()
      )`;
      await q`CREATE INDEX IF NOT EXISTS dbg_answer_attempt_sync_at ON dbg_answer_attempt (sync_id, at)`;
      await q`CREATE INDEX IF NOT EXISTS dbg_answer_attempt_sync_item ON dbg_answer_attempt (sync_id, item_id)`;
      // One row per submitted mock exam.
      await q`CREATE TABLE IF NOT EXISTS dbg_mock_attempt (
        id text PRIMARY KEY,
        sync_id text NOT NULL,
        kind text NOT NULL,
        title text,
        at bigint NOT NULL,
        seconds integer,
        total integer NOT NULL,
        scored integer NOT NULL,
        correct integer NOT NULL,
        pct real NOT NULL,
        by_domain jsonb NOT NULL,
        items jsonb NOT NULL,
        received_at timestamptz NOT NULL DEFAULT now()
      )`;
      await q`CREATE INDEX IF NOT EXISTS dbg_mock_attempt_sync_at ON dbg_mock_attempt (sync_id, at)`;
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}
// A sync id is a random UUID the browser generates. It is the capability: keep it private.
export const validId = (s: string | null): s is string => !!s && /^[0-9a-f-]{36}$/i.test(s);
export const dbConfigured = () => !!(process.env.DATABASE_URL || process.env.POSTGRES_URL);
