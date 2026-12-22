const CONFIGURED_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

export const API_BASE_URL = CONFIGURED_API_BASE_URL;

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const isCapacitor =
      window.location.protocol === "capacitor:" ||
      window.location.protocol === "ionic:" ||
      "Capacitor" in window;
    const isLocalHost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isCapacitor && !isLocalHost && CONFIGURED_API_BASE_URL.includes("localhost")) {
      return `${window.location.origin}/api/v1`;
    }
  }
  return CONFIGURED_API_BASE_URL;
}

export type BackendRole = "ADMIN" | "OFFICER" | "AUDITOR" | "CONSUMER";

export interface AuthSession {
  access_token: string;
  token_type: string;
  role: BackendRole;
  user_id: string;
  full_name: string;
}

export interface UserOut {
  id: string;
  email: string;
  full_name: string;
  role: BackendRole;
  zone: string | null;
  is_active: boolean;
  scan_count: number;
  created_at: string;
}

export interface UserCreatePayload {
  email: string;
  full_name: string;
  password: string;
  role_name: BackendRole;
  zone?: string;
}

export interface UserUpdatePayload {
  full_name?: string;
  zone?: string;
  role_name?: BackendRole;
  is_active?: boolean;
}

export interface ImageOut {
  id: string;
  frame_index: number;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  quality_status: string;
  quality_metrics: {
    passed?: boolean;
    status?: string;
    failed_metric?: string | null;
    blur_score?: number;
    glare_ratio?: number;
    estimated_text_height_px?: number;
    framing_ratio?: number;
    preprocess?: {
      success?: boolean;
      deskew_angle_deg?: number;
      upscaled?: boolean;
      reason?: string | null;
    };
  } | null;
  has_preprocessed: boolean;
}

export interface InspectionSummaryOut {
  id: string;
  officer_id: string;
  status: string;
  decision_reason: string | null;
  category_id: string | null;
  pdp_area_cm2: number | null;
  source: string;
  product_name: string | null;
  barcode: string | null;
  location: string | null;
  first_image_id: string | null;
  pass_count: number;
  fail_count: number;
  score_pct: number | null;
  created_at: string;
  updated_at: string;
  image_count: number;
}

export interface InspectionDetailOut extends InspectionSummaryOut {
  images: ImageOut[];
}

export interface ManualInspectionRequest {
  barcode?: string;
  product_name?: string;
  mrp?: string;
  net_quantity?: string;
  manufacture_date?: string;
  expiry_date?: string;
  manufacturer?: string;
  consumer_care?: string;
  country_of_origin?: string;
  category_id?: string;
  pdp_area_cm2?: number;
  location?: string;
}

export interface OcrResultOut {
  id: string;
  image_id: string;
  tier: string;
  mean_confidence: number;
  tokens: Array<{
    text: string;
    bbox: number[];
    confidence: number;
    surface_layer?: string;
  }>;
}

export interface ExtractedFieldOut {
  id: string;
  image_id: string | null;
  field_name: string;
  raw_value: string;
  canonical_value: string | null;
  unit: string | null;
  si_base_value: number | null;
  si_base_unit: string | null;
  confidence: number;
  bbox_norm: number[] | null;
  surface_layer: string;
  status: string;
}

export interface InspectionFieldsOut {
  inspection_id: string;
  status: string;
  ocr_results: OcrResultOut[];
  extracted_fields: ExtractedFieldOut[];
}

export interface PatchFieldsRequest {
  barcode?: string;
  product_name?: string;
  generic_name?: string;
  mrp?: string;
  net_quantity?: string;
  manufacture_date?: string;
  expiry_date?: string;
  manufacturer?: string;
  consumer_care?: string;
  country_of_origin?: string;
  category_id?: string;
  pdp_area_cm2?: number;
}

export interface EvidenceOut {
  id: string;
  field_name: string;
  resolution_status: string;
  resolved_value: string | null;
  unit: string | null;
  confidence: number | null;
  candidates: Array<Record<string, unknown>> | null;
  conflict_detail: Record<string, unknown> | null;
}

export interface FindingOut {
  id: string;
  rule_code: string;
  field_name: string;
  primitive: string;
  status: string;
  violation_flag: string | null;
  message: string;
  details: Record<string, unknown> | null;
}

export interface InspectionResultsOut {
  inspection_id: string;
  status: string;
  decision_reason: string | null;
  category_id: string | null;
  category_confidence: number | null;
  category_method: string | null;
  locked_rule_version_id: string | null;
  source: string;
  product_name: string | null;
  barcode: string | null;
  location: string | null;
  pdp_area_cm2: number | null;
  created_at: string | null;
  first_image_id: string | null;
  pass_count: number;
  fail_count: number;
  score_pct: number | null;
  state_vector: Record<string, unknown> | null;
  evidences: EvidenceOut[];
  findings: FindingOut[];
}

export interface ReviewRequest {
  action:
    | "ACCEPT"
    | "OVERRIDE_COMPLIANT"
    | "OVERRIDE_NON_COMPLIANT"
    | "REQUEST_REINSPECTION"
    | "SELECT_CATEGORY";
  notes?: string;
  selected_category_id?: string;
}

export interface ReviewOut {
  id: string;
  inspection_id: string;
  officer_id: string;
  action: string;
  previous_status: string;
  new_status: string;
  notes: string | null;
  selected_category_id: string | null;
  created_at: string;
}

export interface ReportOut {
  id: string;
  inspection_id: string;
  report_number: string;
  terminal_status: string;
  summary: {
    inspection_id: string;
    officer_id: string;
    terminal_status: string;
    decision_reason: string | null;
    category_id: string | null;
    locked_rule_version_id: string | null;
    state_vector: Record<string, unknown> | null;
    evidences: Array<{
      field_name: string;
      resolution_status: string;
      resolved_value: string | null;
      unit: string | null;
      confidence: number | null;
    }>;
    findings: Array<{
      rule_code: string;
      field_name: string;
      status: string;
      violation_flag: string | null;
      message: string;
    }>;
    reviews: Array<{
      action: string;
      previous_status: string;
      new_status: string;
      notes: string | null;
    }>;
  };
  created_at: string;
}

export interface CategoryOut {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export interface ActiveRuleSetOut {
  id: string;
  rule_set_code: string;
  rule_set_name: string;
  version: string;
  effective_from: string;
  effective_to: string | null;
  rules: Array<{
    rule_code: string;
    field_name: string;
    primitive: string;
    severity: string;
    description: string | null;
  }>;
}

export interface RuleOut {
  id: string;
  rule_code: string;
  field_name: string;
  primitive: string;
  severity: string;
  constraint_json: Record<string, unknown>;
  description: string | null;
  violations_30d: number;
}

export interface RuleVersionOut {
  id: string;
  rule_set_code: string;
  rule_set_name: string;
  version: string;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
  rule_count: number;
  created_at: string;
}

export interface RuleVersionDetailOut extends RuleVersionOut {
  yaml_source: string | null;
  rules: RuleOut[];
}

export interface AuditLogOut {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface AdminSummaryOut {
  total_users: number;
  active_users: number;
  inactive_users: number;
  active_rule_versions: number;
  active_rules: number;
  total_inspections_30d: number;
  non_compliant_30d: number;
  violation_rate_pct: number;
  open_consumer_complaints: number;
}

export interface ComplaintOut {
  inspection_id: string;
  officer_id: string;
  category_id: string | null;
  decision_reason: string | null;
  violations: string[];
  created_at: string;
}

export interface ConsumerComplaintOut {
  id: string;
  user_id: string | null;
  barcode: string | null;
  product_name: string;
  field_name: string | null;
  issue_summary: string;
  location: string | null;
  reporter_contact: string | null;
  status: string;
  created_at: string;
}

export interface AnalyticsOut {
  period: "7d" | "30d" | "90d";
  total_scans: number;
  compliant_count: number;
  non_compliant_count: number;
  review_required_count: number;
  compliance_rate_pct: number;
  avg_score_pct: number;
  daily_activity: Array<{
    date: string;
    label: string;
    total: number;
    pass_count: number;
    fail_count: number;
  }>;
  by_category: Array<{
    category_id: string;
    category_name: string;
    count: number;
    compliance_pct: number;
  }>;
  top_violations: Array<{
    violation_flag: string;
    field_name: string;
    count: number;
  }>;
}

export interface ConsumerScanOut {
  barcode: string | null;
  product_name: string | null;
  brand: string | null;
  category_id: string | null;
  status: "COMPLIANT" | "NON_COMPLIANT" | "REVIEW_REQUIRED";
  decision_reason: string | null;
  quality_passed: boolean;
  quality_status: string;
  fields: Array<{
    field_name: string;
    label: string;
    value: string | null;
    unit: string | null;
    status: "PASS" | "FAIL" | "WARN";
  }>;
  violations: string[];
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

function parseFastApiDetail(errBody: unknown, status: number): string {
  if (errBody && typeof errBody === "object" && "detail" in errBody) {
    const detail = (errBody as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      return detail
        .map((d) => {
          if (d && typeof d === "object") {
            const loc = Array.isArray((d as { loc?: unknown[] }).loc)
              ? (d as { loc: unknown[] }).loc.slice(1).join(".")
              : "";
            const msg = (d as { msg?: string }).msg || "Validation error";
            return loc ? `${loc}: ${msg}` : msg;
          }
          return String(d);
        })
        .join("; ");
    }
  }
  return `Request failed (${status})`;
}

async function request<T>(
  path: string,
  token?: string | null,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
  if (!res.ok) {
    if (res.status === 401 && token && unauthorizedHandler) {
      unauthorizedHandler();
    }
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      msg = parseFastApiDetail(body, res.status);
    } catch {
      // ignore non-JSON body
    }
    throw new ApiError(res.status, msg);
  }
  return (await res.json()) as T;
}

export const api = {
  // Auth & Profile
  login: (email: string, password: string) =>
    request<AuthSession>("/auth/login", undefined, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  getMe: (token: string) => request<UserOut>("/auth/me", token),

  updateMe: (token: string, payload: { full_name?: string; zone?: string }) =>
    request<UserOut>("/auth/me", token, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  changePassword: (token: string, payload: { current_password: string; new_password: string }) =>
    request<{ status: string; message: string }>("/auth/change-password", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Inspections
  createInspection: (token: string, formData: FormData) =>
    request<InspectionDetailOut>("/inspections", token, {
      method: "POST",
      body: formData,
    }),

  createManualInspection: (token: string, payload: ManualInspectionRequest) =>
    request<InspectionResultsOut>("/inspections/manual", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listInspections: (token: string, params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<InspectionSummaryOut[]>(`/inspections${suffix}`, token);
  },

  getInspection: (token: string, id: string) =>
    request<InspectionDetailOut>(`/inspections/${id}`, token),

  fetchImageBlobUrl: async (
    token: string,
    inspectionId: string,
    imageId: string,
    variant: "raw" | "preprocessed" = "raw"
  ): Promise<string> => {
    const res = await fetch(
      `${getApiBaseUrl()}/inspections/${inspectionId}/images/${imageId}/file?variant=${variant}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) throw new ApiError(res.status, `Failed to load image (${res.status})`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },

  runOcr: (token: string, id: string) =>
    request<InspectionFieldsOut>(`/inspections/${id}/ocr`, token, {
      method: "POST",
    }),

  getFields: (token: string, id: string) =>
    request<InspectionFieldsOut>(`/inspections/${id}/fields`, token),

  patchFields: (token: string, id: string, payload: PatchFieldsRequest) =>
    request<InspectionResultsOut>(`/inspections/${id}/fields`, token, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  evaluateInspection: (
    token: string,
    id: string,
    payload: { async_mode?: boolean; override_category_id?: string | null } = { async_mode: false }
  ) =>
    request<InspectionResultsOut>(`/inspections/${id}/evaluate`, token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getResults: (token: string, id: string) =>
    request<InspectionResultsOut>(`/inspections/${id}/results`, token),

  listCategories: (token: string) =>
    request<CategoryOut[]>("/inspections/meta/categories", token),

  listActiveRulesMeta: (token: string) =>
    request<ActiveRuleSetOut[]>("/inspections/meta/rules", token),

  submitReview: (token: string, id: string, payload: ReviewRequest) =>
    request<ReviewOut>(`/inspections/${id}/review`, token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  generateReport: (token: string, id: string) =>
    request<ReportOut>(`/inspections/${id}/report`, token, { method: "POST" }),

  getReports: (token: string, id: string) =>
    request<ReportOut[]>(`/inspections/${id}/report`, token),

  // Analytics
  getAnalytics: (token: string, period: "7d" | "30d" | "90d" = "7d") =>
    request<AnalyticsOut>(`/analytics?period=${period}`, token),

  // Consumer (public / optional auth)
  consumerScan: (formData: FormData, token?: string | null) =>
    request<ConsumerScanOut>("/consumer/scan", token, {
      method: "POST",
      body: formData,
    }),

  submitConsumerComplaint: (
    payload: {
      barcode?: string;
      product_name: string;
      field_name?: string;
      issue_summary: string;
      location?: string;
      reporter_contact?: string;
    },
    token?: string | null
  ) =>
    request<ConsumerComplaintOut>("/consumer/complaints", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listConsumerComplaints: (token: string) =>
    request<ConsumerComplaintOut[]>("/consumer/complaints", token),

  // Admin
  getAdminSummary: (token: string) => request<AdminSummaryOut>("/admin/summary", token),

  listUsers: (token: string) => request<UserOut[]>("/admin/users", token),

  createUser: (token: string, payload: UserCreatePayload) =>
    request<UserOut>("/admin/users", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateUser: (token: string, userId: string, payload: UserUpdatePayload) =>
    request<UserOut>(`/admin/users/${userId}`, token, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listRules: (token: string) => request<RuleVersionOut[]>("/admin/rules", token),

  getRuleDetail: (token: string, ruleVersionId: string) =>
    request<RuleVersionDetailOut>(`/admin/rules/${ruleVersionId}`, token),

  toggleRuleVersion: (token: string, ruleVersionId: string) =>
    request<RuleVersionOut>(`/admin/rules/${ruleVersionId}/toggle`, token, {
      method: "PATCH",
    }),

  compileYamlRule: (token: string, yaml_source: string) =>
    request<RuleVersionOut>("/admin/rules/compile-yaml", token, {
      method: "POST",
      body: JSON.stringify({ yaml_source }),
    }),

  listAuditLogs: (token: string, limit = 150) =>
    request<AuditLogOut[]>(`/admin/audit-logs?limit=${limit}`, token),

  listComplaints: (token: string) => request<ComplaintOut[]>("/admin/complaints", token),

  listAdminConsumerComplaints: (token: string) =>
    request<ConsumerComplaintOut[]>("/admin/consumer-complaints", token),
};
