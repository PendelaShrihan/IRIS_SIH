# IRIS Backend API Contract

> Generated from direct inspection of `backend/` (including frontend-alignment updates).

---

## 1. Framework, Runtime, Port & Startup

- **Framework**: FastAPI `0.115.6` with Pydantic v2 (`2.10.4`), SQLAlchemy `2.0.36`, Alembic `1.14.0`, and Uvicorn `0.34.0`.
- **Runtime**:
  - Docker container ([backend/Dockerfile](file:///d:/Projects/SIH2/backend/Dockerfile)): `python:3.11-slim` (with `libpq-dev`, `libgl1`, `libglib2.0-0`, `build-essential`).
  - Local development: Python 3.12 / 3.13 (or 3.11+).
- **Default Port**: `8000` (configurable via `API_PORT` in Docker Compose, mapped `8000:8000`).
- **Interactive API Docs**:
  - Swagger UI: `GET /docs`
  - ReDoc: `GET /redoc`
  - OpenAPI schema: `GET /openapi.json`
- **API Prefix**: `/api/v1` (except system endpoints `/` and `/health`).

### How to Start the Server

#### Via Docker Compose (from repository root)
1. Ensure `.env` exists (`cp .env.example .env`).
2. Start all services (PostgreSQL, Redis, MinIO/SeaweedFS, API, Worker, Frontend):
   ```bash
   docker compose up --build -d
   ```
   Inside `iris_api`, the container runs:
   ```sh
   alembic upgrade head && python -m app.db.seed && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   And `iris_worker` runs:
   ```sh
   python -m app.worker
   ```

#### Local Host Development (from `backend/`)
1. Start backing infrastructure (`docker compose up -d postgres redis minio`).
2. Create and activate a virtual environment, install dependencies, migrate, seed, and start Uvicorn:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   $env:MINIO_ENDPOINT = "localhost:19000"
   alembic upgrade head
   python -m app.db.seed
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
3. *(Optional, required if calling `evaluate` with `async_mode: true`)* Start the Redis background worker in a separate terminal:
   ```powershell
   cd backend
   .\.venv\Scripts\Activate.ps1
   $env:MINIO_ENDPOINT = "localhost:19000"
   python -m app.worker
   ```

---

## 2. Endpoints Overview

| Method | Path | Auth Required | Allowed Roles / Ownership | Path Params | Query Params |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | No | Public | — | — |
| `GET` | `/health` | No | Public | — | — |
| `POST` | `/api/v1/auth/login` | No | Public (active users) | — | — |
| `GET` | `/api/v1/auth/me` | Yes (Bearer JWT) | Any active user (`ADMIN`, `OFFICER`, `AUDITOR`, `CONSUMER`) | — | — |
| `PATCH` | `/api/v1/auth/me` | Yes (Bearer JWT) | Any active user | — | — |
| `POST` | `/api/v1/auth/change-password` | Yes (Bearer JWT) | Any active user | — | — |
| `GET` | `/api/v1/admin/users` | Yes (Bearer JWT) | `ADMIN` only | — | — |
| `POST` | `/api/v1/admin/users` | Yes (Bearer JWT) | `ADMIN` only | — | — |
| `PATCH` | `/api/v1/admin/users/{user_id}` | Yes (Bearer JWT) | `ADMIN` only | `user_id: str` | — |
| `GET` | `/api/v1/admin/rules` | Yes (Bearer JWT) | `ADMIN` only | — | — |
| `GET` | `/api/v1/admin/rules/{rule_version_id}` | Yes (Bearer JWT) | `ADMIN` only | `rule_version_id: str` | — |
| `PATCH` | `/api/v1/admin/rules/{rule_version_id}/toggle` | Yes (Bearer JWT) | `ADMIN` only | `rule_version_id: str` | — |
| `POST` | `/api/v1/admin/rules/compile-yaml` | Yes (Bearer JWT) | `ADMIN` only | — | — |
| `GET` | `/api/v1/admin/audit-logs` | Yes (Bearer JWT) | `ADMIN` only | — | `limit` (`int`, default `100`, max `500`) |
| `GET` | `/api/v1/admin/complaints` | Yes (Bearer JWT) | `ADMIN` only | — | — |
| `GET` | `/api/v1/admin/consumer-complaints` | Yes (Bearer JWT) | `ADMIN`, `AUDITOR` | — | — |
| `GET` | `/api/v1/admin/summary` | Yes (Bearer JWT) | `ADMIN` only | — | — |
| `POST` | `/api/v1/inspections` | Yes (Bearer JWT) | `ADMIN`, `OFFICER`, `AUDITOR` | — | — |
| `POST` | `/api/v1/inspections/manual` | Yes (Bearer JWT) | `ADMIN`, `OFFICER`, `AUDITOR` | — | — |
| `GET` | `/api/v1/inspections` | Yes (Bearer JWT) | `ADMIN`/`AUDITOR` (all), `OFFICER` (own only) | — | `status` (`str`), `status_filter` (`str`), `search` (`str`) |
| `GET` | `/api/v1/inspections/{inspection_id}` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `GET` | `/api/v1/inspections/{inspection_id}/images/{image_id}/file` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str`, `image_id: str` | `variant` (`str`, default `"raw"`; `"preprocessed"` supported) |
| `POST` | `/api/v1/inspections/{inspection_id}/ocr` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `GET` | `/api/v1/inspections/{inspection_id}/fields` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `POST` | `/api/v1/inspections/{inspection_id}/evaluate` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `GET` | `/api/v1/inspections/{inspection_id}/results` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `GET` | `/api/v1/inspections/meta/categories` | Yes (Bearer JWT) | Any active user | — | — |
| `GET` | `/api/v1/inspections/meta/rules` | Yes (Bearer JWT) | Any active user | — | — |
| `POST` | `/api/v1/inspections/{inspection_id}/review` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `POST` | `/api/v1/inspections/{inspection_id}/report` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `GET` | `/api/v1/inspections/{inspection_id}/report` | Yes (Bearer JWT) | Owner, `AUDITOR`, or `ADMIN` | `inspection_id: str` | — |
| `GET` | `/api/v1/analytics` | Yes (Bearer JWT) | `ADMIN`/`AUDITOR` (all), `OFFICER` (own only) | — | `period` (`"7d" \| "30d" \| "90d"`, default `"7d"`) |
| `POST` | `/api/v1/consumer/scan` | No (Public) | Public | — | — |
| `POST` | `/api/v1/consumer/complaints` | Optional Bearer JWT | Public or authenticated user | — | — |
| `GET` | `/api/v1/consumer/complaints` | Yes (Bearer JWT) | `CONSUMER` (own only), `OFFICER`/`AUDITOR`/`ADMIN` (all) | — | — |

---

## 3. Exact Request & Response Schemas (with Status Codes & Errors)

### Standard Error Formats

1. **Application / Auth / Permission `HTTPException` (`400`, `401`, `403`, `404`, `413`)**:
   ```json
   { "detail": "Human-readable error message." }
   ```
2. **Pydantic / FastAPI Request Validation Error (`422 Unprocessable Entity`)**:
   ```json
   {
     "detail": [
       {
         "type": "string_pattern_mismatch",
         "loc": ["body", "email"],
         "msg": "String should match pattern '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'",
         "input": "invalid"
       }
     ]
   }
   ```

---

### System Endpoints

#### `GET /` → `200 OK`
```json
{
  "service": "IRIS LMPC Compliance API",
  "version": "0.1.0",
  "docs": "/docs",
  "health": "/health",
  "api_prefix": "/api/v1"
}
```

#### `GET /health` → `200 OK`
```json
{
  "status": "ok",
  "database": "connected",
  "version": "0.1.0"
}
```
*(Returns `"status": "degraded"`, `"database": "disconnected"` if DB check fails.)*

---

### Auth & Profile Endpoints

#### `POST /api/v1/auth/login`
- **Request (`LoginRequest`)**: `{ "email": "officer@iris.gov.in", "password": "string" }`
- **Response `200 OK` (`TokenResponse`)**:
  ```json
  {
    "access_token": "<jwt-string>",
    "token_type": "bearer",
    "role": "OFFICER",
    "user_id": "uuid-string",
    "full_name": "LMPC Field Officer"
  }
  ```
- **Errors**: `401` (`"Invalid email or password."`), `403` (`"User account is inactive."`), `422`.

#### `GET /api/v1/auth/me` → `200 OK` (`UserOut`)
```json
{
  "id": "uuid-string",
  "email": "officer@iris.gov.in",
  "full_name": "LMPC Field Officer",
  "role": "OFFICER",
  "zone": "Zone 3, New Delhi",
  "is_active": true,
  "scan_count": 0,
  "created_at": "2026-12-17T01:18:00+00:00"
}
```

#### `PATCH /api/v1/auth/me`
- **Request (`ProfileUpdate`)**: `{ "full_name": "string | null", "zone": "string | null" }`
- **Response `200 OK` (`UserOut`)**: Updated user profile.

#### `POST /api/v1/auth/change-password`
- **Request (`ChangePasswordRequest`)**: `{ "current_password": "string", "new_password": "string (min 6 chars)" }`
- **Response `200 OK`**: `{ "status": "ok", "message": "Password updated successfully." }`
- **Errors**: `400` (`"Current password is incorrect."`), `422`.

---

### Admin Endpoints

#### `GET /api/v1/admin/users` → `200 OK` (`list[UserOut]`)

#### `POST /api/v1/admin/users`
- **Request (`UserCreate`)**:
  ```json
  {
    "email": "new.officer@iris.gov.in",
    "full_name": "Inspector Name",
    "password": "string",
    "role_name": "OFFICER",
    "zone": "Zone 1, Mumbai"
  }
  ```
  - Valid `role_name`: `"ADMIN"`, `"OFFICER"`, `"AUDITOR"`, `"CONSUMER"`.
- **Response `201 Created` (`UserOut`)**
- **Errors**: `400` (`"Email already registered."` or `"Unknown role '<role_name>'."`).

#### `PATCH /api/v1/admin/users/{user_id}`
- **Request (`UserUpdate`)**:
  ```json
  {
    "full_name": "string | null",
    "zone": "string | null",
    "role_name": "AUDITOR | null",
    "is_active": false
  }
  ```
- **Response `200 OK` (`UserOut`)**
- **Errors**: `404` (`"User not found."`), `400` (`"Unknown role '<role_name>'."`).

#### `GET /api/v1/admin/rules` → `200 OK` (`list[RuleVersionOut]`)
```json
[
  {
    "id": "uuid-string",
    "rule_set_code": "LMPC_PACKAGED_COMMODITIES_2011",
    "rule_set_name": "Legal Metrology (Packaged Commodities) Rules, 2011",
    "version": "2.0.0",
    "effective_from": "2024-01-01",
    "effective_to": null,
    "is_active": true,
    "rule_count": 11,
    "created_at": "2026-12-17T01:18:00+00:00"
  }
]
```

#### `GET /api/v1/admin/rules/{rule_version_id}` → `200 OK` (`RuleVersionDetailOut`)
Includes `RuleVersionOut` fields plus `yaml_source: str | null` and `rules`:
```json
{
  "id": "uuid-string",
  "rule_set_code": "LMPC_PACKAGED_COMMODITIES_2011",
  "rule_set_name": "Legal Metrology (Packaged Commodities) Rules, 2011",
  "version": "2.0.0",
  "effective_from": "2024-01-01",
  "effective_to": null,
  "is_active": true,
  "rule_count": 11,
  "created_at": "2026-12-17T01:18:00+00:00",
  "yaml_source": "...",
  "rules": [
    {
      "id": "uuid-string",
      "rule_code": "LMPC_MRP_PRESENCE",
      "field_name": "mrp",
      "primitive": "PRESENCE",
      "severity": "CRITICAL",
      "constraint_json": { "required": true },
      "description": "Maximum Retail Price (inclusive of all taxes) must be declared.",
      "violations_30d": 0
    }
  ]
}
```

#### `PATCH /api/v1/admin/rules/{rule_version_id}/toggle` → `200 OK` (`RuleVersionOut`)
Toggles `is_active` on the rule version.

#### `POST /api/v1/admin/rules/compile-yaml`
- **Request (`CompileYamlRequest`)**: `{ "yaml_source": "<full YAML string>" }`
- **Response `201 Created` (`RuleVersionOut`)**
- **Errors**: `400` (`RuleCompilationError`, duplicate version, or unknown category).

#### `GET /api/v1/admin/audit-logs?limit=100` → `200 OK` (`list[AuditLogOut]`)
```json
[
  {
    "id": "uuid-string",
    "actor_id": "uuid-string | null",
    "actor_name": "IRIS Administrator | null",
    "actor_email": "admin@iris.gov.in | null",
    "action": "USER_LOGIN",
    "resource_type": "USER",
    "resource_id": "uuid-string | null",
    "details": {},
    "ip_address": "127.0.0.1 | null",
    "created_at": "2026-12-17T01:18:00+00:00"
  }
]
```

#### `GET /api/v1/admin/complaints` → `200 OK` (`list[ComplaintOut]`)
Non-compliant inspections list (`inspection_id`, `officer_id`, `category_id`, `decision_reason`, `violations`, `created_at`).

#### `GET /api/v1/admin/consumer-complaints` → `200 OK` (`list[ConsumerComplaintAdminOut]`)
Public/consumer-submitted complaints (`id`, `user_id`, `barcode`, `product_name`, `field_name`, `issue_summary`, `location`, `reporter_contact`, `status`, `created_at`).

#### `GET /api/v1/admin/summary` → `200 OK` (`AdminSummaryOut`)
```json
{
  "total_users": 4,
  "active_users": 4,
  "inactive_users": 0,
  "active_rule_versions": 1,
  "active_rules": 11,
  "total_inspections_30d": 0,
  "non_compliant_30d": 0,
  "violation_rate_pct": 0.0,
  "open_consumer_complaints": 0
}
```

---

### Inspection Endpoints

#### `POST /api/v1/inspections`
- **Content-Type**: `multipart/form-data` (see Section 4).
- **Form Fields**: `files` (`list[UploadFile]`, required), `idempotency_key`, `pdp_area_cm2`, `enforce_batch_min` (default `true`), `product_name`, `barcode`, `location`.
- **Response `201 Created` (`InspectionDetailOut`)**
- **Errors**: `400`, `403`, `413`.

#### `POST /api/v1/inspections/manual`
- **Request (`ManualInspectionRequest`, `application/json`)**:
  ```json
  {
    "barcode": "8901030895528",
    "product_name": "Herbal Care Shampoo 500ml",
    "mrp": "299.00",
    "net_quantity": "500 ml",
    "manufacture_date": "06/2025",
    "expiry_date": "06/2027",
    "manufacturer": "HerbalCare Pvt Ltd, Pune 411018",
    "consumer_care": "1800-111-2222",
    "country_of_origin": "India",
    "category_id": "COSMETICS",
    "pdp_area_cm2": 120.0,
    "location": "Connaught Place, New Delhi"
  }
  ```
  Requires at least 2 non-empty label fields. Normalizes inputs through `extract_fields_from_tokens` and runs Stages 5–10 (`run_evaluation_pipeline`) synchronously.
- **Response `201 Created` (`InspectionResultsOut`)**
- **Errors**: `400` (`< 2` fields or unknown `category_id`), `403`.

#### `GET /api/v1/inspections?status=&search=`
- **Response `200 OK`**: `list[InspectionSummaryOut]`:
  ```json
  [
    {
      "id": "uuid-string",
      "officer_id": "uuid-string",
      "status": "COMPLIANT",
      "decision_reason": "ALL_STATUTORY_CHECKS_PASSED",
      "category_id": "COSMETICS",
      "pdp_area_cm2": 120.0,
      "source": "SCAN",
      "product_name": "Herbal Care Shampoo 500ml",
      "barcode": "8901030895528",
      "location": "Connaught Place, New Delhi",
      "first_image_id": "uuid-string | null",
      "pass_count": 8,
      "fail_count": 0,
      "score_pct": 100,
      "created_at": "2026-12-17T01:20:00+00:00",
      "updated_at": "2026-12-17T01:21:00+00:00",
      "image_count": 6
    }
  ]
  ```

#### `GET /api/v1/inspections/{inspection_id}` → `200 OK` (`InspectionDetailOut`)
Same as `InspectionSummaryOut` plus `images: list[ImageOut]`.

#### `GET /api/v1/inspections/{inspection_id}/images/{image_id}/file?variant=raw` → `200 OK` (binary image)

#### `POST /api/v1/inspections/{inspection_id}/ocr` → `200 OK` (`InspectionFieldsOut`)
Optional JSON body `OcrRunRequest` (`tokens_by_frame`).

#### `GET /api/v1/inspections/{inspection_id}/fields` → `200 OK` (`InspectionFieldsOut`)

#### `POST /api/v1/inspections/{inspection_id}/evaluate` → `200 OK` (`InspectionResultsOut`)
Optional JSON body `EvaluateRequest` (`{ "async_mode": false, "override_category_id": null }`).

#### `GET /api/v1/inspections/{inspection_id}/results` → `200 OK` (`InspectionResultsOut`)
Includes `inspection_id`, `status`, `decision_reason`, `category_id`, `category_confidence`, `category_method`, `locked_rule_version_id`, `source`, `product_name`, `barcode`, `location`, `pdp_area_cm2`, `created_at`, `first_image_id`, `pass_count`, `fail_count`, `score_pct`, `state_vector`, `evidences`, `findings`.

#### `GET /api/v1/inspections/meta/categories` → `200 OK` (`list[CategoryOut]`)

#### `GET /api/v1/inspections/meta/rules` → `200 OK`
Active `RuleVersion` summaries with their `rules` (readable by `OFFICER`, `AUDITOR`, `ADMIN`, `CONSUMER`).

#### `POST /api/v1/inspections/{inspection_id}/review` → `201 Created` (`ReviewOut`)
Actions: `ACCEPT`, `OVERRIDE_COMPLIANT`, `OVERRIDE_NON_COMPLIANT`, `REQUEST_REINSPECTION`, `SELECT_CATEGORY`.

#### `POST /api/v1/inspections/{inspection_id}/report` → `201 Created` (`ReportOut`)

#### `GET /api/v1/inspections/{inspection_id}/report` → `200 OK` (`list[ReportOut]`)

---

### Analytics Endpoints

#### `GET /api/v1/analytics?period=7d`
- **Query Params**: `period` (`"7d"` | `"30d"` | `"90d"`, default `"7d"`).
- **Response `200 OK` (`AnalyticsOut`)**:
  ```json
  {
    "period": "7d",
    "total_scans": 12,
    "compliant_count": 9,
    "non_compliant_count": 2,
    "review_required_count": 1,
    "compliance_rate_pct": 75.0,
    "avg_score_pct": 88.5,
    "daily_activity": [
      { "date": "2026-12-17", "label": "Thu", "total": 4, "pass_count": 3, "fail_count": 1 }
    ],
    "by_category": [
      { "category_id": "COSMETICS", "category_name": "Cosmetics & Personal Care", "count": 6, "compliance_pct": 83.3 }
    ],
    "top_violations": [
      { "violation_flag": "MISSING_EXPIRY_DATE", "field_name": "expiry_date", "count": 2 }
    ]
  }
  ```

---

### Consumer Endpoints

#### `POST /api/v1/consumer/scan`
- **Auth**: Public (no token required).
- **Content-Type**: `multipart/form-data` (`file: UploadFile | None`, `barcode: str | None`). At least one must be provided (`400` otherwise).
- **Response `200 OK` (`ConsumerScanOut`)**:
  ```json
  {
    "barcode": "8901030895528",
    "product_name": "Herbal Care Shampoo 500ml",
    "brand": "HerbalCare",
    "category_id": "COSMETICS",
    "status": "REVIEW_REQUIRED",
    "decision_reason": "REGISTRY_MATCH_NO_SCAN",
    "quality_passed": true,
    "quality_status": "PASS",
    "fields": [
      {
        "field_name": "mrp",
        "label": "MRP (Incl. all taxes)",
        "value": "299.00",
        "unit": "INR",
        "status": "PASS"
      }
    ],
    "violations": []
  }
  ```
- **Errors**: `400` (missing inputs or invalid image type/empty file), `404` (barcode-only lookup not found in registry or prior inspections), `413` (image > 15 MB).

#### `POST /api/v1/consumer/complaints`
- **Auth**: Optional Bearer JWT.
- **Request (`ConsumerComplaintCreate`)**:
  ```json
  {
    "barcode": "8901030895528",
    "product_name": "Herbal Care Shampoo 500ml",
    "field_name": "expiry_date",
    "issue_summary": "Best before date missing on bottle label.",
    "location": "New Delhi",
    "reporter_contact": "citizen@example.com"
  }
  ```
- **Response `201 Created` (`ConsumerComplaintOut`)**

#### `GET /api/v1/consumer/complaints`
- **Auth**: Required (`CONSUMER` sees own complaints; `OFFICER`/`AUDITOR`/`ADMIN` see all).
- **Response `200 OK`**: `list[ConsumerComplaintOut]`.

---

## 4. File / Image Upload Requirements

- **`POST /api/v1/inspections`** (`multipart/form-data`):
  - `files` (required, 1 to `MAX_UPLOAD_IMAGES` = `8` images)
  - Optional form fields: `idempotency_key`, `pdp_area_cm2`, `enforce_batch_min` (default `true`), `product_name`, `barcode`, `location`
  - Batch gate: when `enforce_batch_min=true` and `>= 6` files uploaded, requires `MIN_PASSING_FRAMES` (`6`) passing images; otherwise requires `1` passing image.
- **`POST /api/v1/consumer/scan`** (`multipart/form-data`):
  - `file` (optional single `UploadFile`) and/or `barcode` (optional form string)
- **Allowed MIME Types**: `image/jpeg`, `image/png`, `image/webp` (`400` otherwise).
- **Size Limits**: `> 0` bytes (`400` if empty) and `<= 15,728,640` bytes (`15 MB`; `413` if exceeded).
- **Quality Gate Thresholds** ([image_quality.py](file:///d:/Projects/SIH2/backend/app/services/image_quality.py)):
  - Blur (Laplacian variance): `>= 100.0` (`BLUR_RETAKE`)
  - Glare ratio (`pixels > 245 / total`): `<= 0.15` (`GLARE_RETAKE`)
  - Text block height: `>= 20.0` px (`LOW_RESOLUTION_RETAKE`)
  - Framing ratio: `>= 0.40` (`FRAMING_RETAKE`)

---

## 5. Authentication Flow & Authorization

- **Mechanism**: Stateless Bearer JWT (`Authorization: Bearer <access_token>`).
- **Login**: `POST /api/v1/auth/login` with JSON `{email, password}`.
- **JWT Claims**: `sub` (`user.id`), `role`, `iat`, `exp` (`ACCESS_TOKEN_EXPIRE_MINUTES = 120`, `HS256`).
- **Token Refresh**: Not implemented; re-authenticate via `POST /api/v1/auth/login` when expired.
- **Roles**:
  - `ADMIN`: Full access to `/api/v1/admin/*`, all inspections, analytics, consumer complaints.
  - `OFFICER`: Create/scan/manual inspections, view/review/report own inspections, own analytics, meta endpoints.
  - `AUDITOR`: Read/review/report all inspections, global analytics, view consumer complaints, meta endpoints.
  - `CONSUMER`: Consumer scan & complaint submission/listing, meta endpoints.
- **Seeded Accounts** ([seed.py](file:///d:/Projects/SIH2/backend/app/db/seed.py)):
  - `admin@iris.gov.in` / `Admin@123` (`ADMIN`)
  - `officer@iris.gov.in` / `Officer@123` (`OFFICER`)
  - `auditor@iris.gov.in` / `Auditor@123` (`AUDITOR`)
  - `consumer@iris.gov.in` / `Consumer@123` (`CONSUMER`)

---

## 6. CORS Configuration & Required Environment Variables

### CORS Configuration ([main.py](file:///d:/Projects/SIH2/backend/app/main.py))
Configured via `settings.CORS_ORIGINS` (comma-separated string):
- Default: `"http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173"`
- When explicit origins are configured: `allow_credentials=True`, `allow_methods=["*"]`, `allow_headers=["*"]`.
- When `CORS_ORIGINS="*"`: `allow_origins=["*"]`, `allow_credentials=False`.

### Environment Variables ([config.py](file:///d:/Projects/SIH2/backend/app/core/config.py))

| Variable | Default in `Settings` | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `postgresql+psycopg://iris:iris_secret@localhost:5432/iris_lmpc` | SQLAlchemy DB connection URI |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis URL for async worker queue |
| `MINIO_ENDPOINT` | `localhost:9000` | MinIO / S3-compatible endpoint (`19000` on host Docker mapping) |
| `MINIO_ACCESS_KEY` | `minioadmin` | Object storage access key |
| `MINIO_SECRET_KEY` | `minioadmin123` | Object storage secret key |
| `MINIO_BUCKET` | `iris-evidence` | Bucket name |
| `MINIO_SECURE` | `False` | Use HTTPS for MinIO |
| `STORAGE_BACKEND` | `"minio"` | `"minio"` or `"local"` |
| `LOCAL_STORAGE_DIR` | `"./storage_data"` | Local storage folder when `STORAGE_BACKEND="local"` |
| `CORS_ORIGINS` | `"http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173"` | Comma-separated allowed CORS origins (or `"*"`) |
| `JWT_SECRET_KEY` | `"dev-super-secret-change-in-prod"` | Secret key for HS256 JWT signing |
| `JWT_ALGORITHM` | `"HS256"` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `120` | JWT lifetime in minutes |
| `MAX_UPLOAD_IMAGES` | `8` | Max images per inspection upload |
| `MAX_IMAGE_SIZE_BYTES` | `15728640` (`15 MB`) | Max bytes per uploaded image |
| `MIN_PASSING_FRAMES` | `6` | Min passing frames when `enforce_batch_min=True` and `>= 6` files |
