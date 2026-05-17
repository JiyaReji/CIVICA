# CIVICA++ Enhancements (Backward-Compatible)

This document summarizes enhancements added to align with the CIVICA++ workflow and reliability requirements. **No existing features were removed; all changes are additive or configurable.**

---

## Configuration (app/core/config.py)

New settings (all optional, with safe defaults):

| Setting | Default | Purpose |
|--------|---------|---------|
| `DUPLICATE_DETECTION_ENABLED` | True | Prevent duplicate complaints (same location + issue type) |
| `DUPLICATE_RADIUS_KM` | 0.5 | Radius (km) for location match |
| `DUPLICATE_LOOKBACK_DAYS` | 30 | How far back to check for duplicates |
| `DUPLICATE_SAME_ISSUE_TYPE_ONLY` | True | Match only same issue type |
| `MEDIA_AUDIT_LOG_REJECTIONS` | True | Log rejected (fake/AI) media to audit table |
| `URGENCY_AUDIT_LOG_ENABLED` | True | Log urgency score components for transparency |
| `BLOCKCHAIN_HASH_ENABLED` | True | Store SHA-256 hash of complaint metadata on Issue |
| `BLOCKCHAIN_RETRY_ATTEMPTS` | 3 | Retries for hash persistence |
| `VOICE_TRANSCRIPTION_RETRY_ATTEMPTS` | 2 | Retries for audio transcription |
| `VOICE_FALLBACK_ON_FAILURE` | True | Return fallback message if transcription fails |
| `RATE_LIMIT_AUTH_PER_MINUTE` | 10 | Stricter rate limit for /api/auth (brute-force mitigation) |
| `LOG_STRUCTURED` | False | Reserved for future JSON logging |

---

## Duplicate Complaint Detection

- **Module:** `app/core/duplicate_detection.py`
- **Behavior:** Before creating a new issue, the system checks for an existing issue of the same type within `DUPLICATE_RADIUS_KM` and `DUPLICATE_LOOKBACK_DAYS`. Match is by coordinates (haversine) or by address string.
- **API:** If a duplicate is found, `POST /api/posts/create` returns **409 Conflict** with `existing_issue_id` and message. No new issue is created.
- **Disable:** Set `DUPLICATE_DETECTION_ENABLED=false` in env.

---

## Audit Logging

### Rejected Media (Fake / Malicious Content)

- **Table:** `rejected_media_logs` (model `RejectedMediaLog` in `app/models/models.py`)
- **When:** Every time an image is rejected by AI/fake detection (e.g. AI-generated or manipulated), a row is written with `media_path`, `rejection_reason`, `confidence_score`, `detection_method`, `media_type`.
- **Use:** Manual review, analytics, and audit trail. Enable/disable via `MEDIA_AUDIT_LOG_REJECTIONS`.

### Urgency Score Components

- **Table:** `urgency_audit_logs` (model `UrgencyAuditLog`)
- **When:** After an issue is created, the urgency level and a JSON of components (e.g. sentiment_score, category, source) are stored.
- **Use:** Transparency and debugging of urgency scoring. Enable/disable via `URGENCY_AUDIT_LOG_ENABLED`.

---

## Blockchain / Integrity

- **Module:** `app/services/blockchain_service.py`
- **Behavior:** After an issue is created, a SHA-256 hash of canonical metadata (id, issue_type, address, latitude, longitude, created_at) is computed and stored in `Issue.blockchain_hash`. Retries with backoff on failure; failure is non-blocking (complaint is still created).
- **No external chain:** Only hash storage for now; can be extended to write to an external chain later.
- **Disable:** Set `BLOCKCHAIN_HASH_ENABLED=false`.

---

## Voice Processing

- **Retry:** `process_audio_transcription` in `app/services/integration_service.py` retries transcription up to `VOICE_TRANSCRIPTION_RETRY_ATTEMPTS` with delay between attempts.
- **Fallback:** If all attempts fail and `VOICE_FALLBACK_ON_FAILURE` is True, the API returns a user-friendly message instead of a raw error; submission can continue with that text.

---

## Rate Limiting

- **Module:** `app/core/rate_limit.py` (`InMemoryRateLimitMiddleware`)
- **Behavior:** Per-IP rate limit: `RATE_LIMIT_PER_MINUTE` for general API, `RATE_LIMIT_AUTH_PER_MINUTE` for `/api/auth/*` (stricter to mitigate brute-force).
- **Response:** 429 Too Many Requests with JSON body when limit exceeded.
- **Disable:** Set `RATE_LIMIT_ENABLED=false` in config.

---

## Health & Status

- **GET /api/status:** Now includes a simple DB connectivity check and reports `database: "connected"` or `"error: ..."`. Also exposes `duplicate_detection` and `blockchain_hash` feature flags.
- **GET /api/health:** Unchanged (lightweight health check).

---

## Maps

- **Routers:** `app/routers/maps.py`
- **Behavior:** If `get_map_issues` or `get_nearby_issues` throws (e.g. map service or DB issue), the API returns **200** with empty markers / empty issues and an `error` or `source: "fallback"` field instead of 500. Frontend can keep working with empty or cached data.

---

## Migrations

- **migration_v3.py:** Creates `rejected_media_logs` and `urgency_audit_logs` if they do not exist. Safe to run multiple times. Uses `civica_v2.db` by default.
- **Note:** If the app uses `create_all()` on startup, the new tables are created automatically when the new models are loaded; run `migration_v3.py` only if you need to apply to an existing DB that was created before these models existed.

---

## Exception Handling

- **HTTPException:** Detail can be a dict (e.g. `{"message": "...", "existing_issue_id": 123}`). The global exception handler forwards it as JSON so clients can read both message and `existing_issue_id` for 409 duplicate responses.

---

## What Was Not Changed

- No existing APIs or routes were removed or changed in a breaking way.
- No AI models or detection logic were replaced (only retries and fallbacks added).
- Database schema is extended with new tables only; existing columns and tables are unchanged.
- Authority dashboard, gamification (reactions/polls), and auth flows are unchanged; rate limiting and duplicate detection are additive.

---

## Optional Next Steps (Not Implemented in This Pass)

- Refresh token endpoint and storage (auth module).
- Authority action audit table (e.g. status updates, resolution proof uploads).
- Gamification anti-spam (throttle reactions/votes per user per issue).
- Circuit breaker wrapper for external services (Maps, Groq, email).
- Idempotency key header for `POST /create` to avoid double submission.
- Structured (JSON) logging with request_id middleware.
- Unit/integration tests for duplicate detection, blockchain hash, and urgency audit.

These can be added in a follow-up without breaking the current enhancements.
