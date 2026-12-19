import cv2
import numpy as np


def _login(client, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def _make_clean_png() -> bytes:
    img = np.full((600, 800, 3), 235, dtype=np.uint8)
    cv2.rectangle(img, (40, 40), (760, 560), (30, 30, 30), 4)
    cv2.putText(img, "MRP Rs. 150.00", (70, 150), cv2.FONT_HERSHEY_SIMPLEX, 1.1, (10, 10, 10), 3)
    cv2.putText(img, "NET QTY: 500 g", (70, 260), cv2.FONT_HERSHEY_SIMPLEX, 1.1, (10, 10, 10), 3)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def test_profile_password_and_admin_user_management(client):
    admin_token = _login(client, "admin@iris.gov.in", "Admin@123")
    auditor_token = _login(client, "auditor@iris.gov.in", "Auditor@123")

    # Update auditor profile
    prof = client.patch(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {auditor_token}"},
        json={"zone": "West Zone, Mumbai"},
    )
    assert prof.status_code == 200
    assert prof.json()["zone"] == "West Zone, Mumbai"
    assert prof.json()["role"] == "AUDITOR"

    # Change password and restore
    ch = client.post(
        "/api/v1/auth/change-password",
        headers={"Authorization": f"Bearer {auditor_token}"},
        json={"current_password": "Auditor@123", "new_password": "NewAuditor@123"},
    )
    assert ch.status_code == 200
    assert client.post("/api/v1/auth/login", json={"email": "auditor@iris.gov.in", "password": "NewAuditor@123"}).status_code == 200
    client.post(
        "/api/v1/auth/change-password",
        headers={"Authorization": f"Bearer {auditor_token}"},
        json={"current_password": "NewAuditor@123", "new_password": "Auditor@123"},
    )

    # Admin creates and updates user (deactivate/reactivate + role change)
    created = client.post(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "email": "temp.officer@iris.gov.in",
            "full_name": "Temp Officer",
            "password": "TempUser@123",
            "role_name": "OFFICER",
            "zone": "Zone 2, Ahmedabad",
        },
    )
    assert created.status_code == 201
    uid = created.json()["id"]
    assert created.json()["zone"] == "Zone 2, Ahmedabad"

    upd = client.patch(
        f"/api/v1/admin/users/{uid}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"is_active": False, "role_name": "AUDITOR"},
    )
    assert upd.status_code == 200
    assert upd.json()["is_active"] is False
    assert upd.json()["role"] == "AUDITOR"


def test_manual_inspection_filters_rules_and_analytics(client):
    officer_token = _login(client, "officer@iris.gov.in", "Officer@123")
    auditor_token = _login(client, "auditor@iris.gov.in", "Auditor@123")
    admin_token = _login(client, "admin@iris.gov.in", "Admin@123")

    # Manual inspection without image file
    man = client.post(
        "/api/v1/inspections/manual",
        headers={"Authorization": f"Bearer {officer_token}"},
        json={
            "barcode": "8901030895528",
            "product_name": "Herbal Care Shampoo 500ml",
            "mrp": "299.00",
            "net_quantity": "500 ml",
            "manufacture_date": "06/2025",
            "manufacturer": "HerbalCare Pvt Ltd, Pune 411018",
            "consumer_care": "1800-111-2222",
            "country_of_origin": "India",
            "location": "Connaught Place, New Delhi",
        },
    )
    assert man.status_code == 201
    body = man.json()
    assert body["source"] == "MANUAL"
    assert body["category_id"] == "COSMETICS"
    assert body["status"] == "COMPLIANT"
    assert body["pass_count"] >= 1

    # List inspections with search & status filters (and verify auditor can view all)
    listed = client.get(
        "/api/v1/inspections?status=COMPLIANT&search=Herbal",
        headers={"Authorization": f"Bearer {auditor_token}"},
    )
    assert listed.status_code == 200
    assert any(i["id"] == body["inspection_id"] for i in listed.json())

    # Officer meta rules endpoint
    meta_rules = client.get("/api/v1/inspections/meta/rules", headers={"Authorization": f"Bearer {officer_token}"})
    assert meta_rules.status_code == 200
    assert len(meta_rules.json()) >= 1
    rv_id = meta_rules.json()[0]["id"]

    # Admin rule detail, summary, audit logs with IP
    detail = client.get(f"/api/v1/admin/rules/{rv_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert detail.status_code == 200
    assert len(detail.json()["rules"]) >= 1

    summary = client.get("/api/v1/admin/summary", headers={"Authorization": f"Bearer {admin_token}"})
    assert summary.status_code == 200
    assert summary.json()["total_users"] >= 4

    logs = client.get("/api/v1/admin/audit-logs", headers={"Authorization": f"Bearer {admin_token}"})
    assert logs.status_code == 200
    assert "ip_address" in logs.json()[0]
    assert "actor_name" in logs.json()[0]

    # Analytics endpoint
    analytics = client.get("/api/v1/analytics?period=7d", headers={"Authorization": f"Bearer {officer_token}"})
    assert analytics.status_code == 200
    a_json = analytics.json()
    assert a_json["total_scans"] >= 1
    assert len(a_json["daily_activity"]) == 7


def test_consumer_scan_and_complaints(client):
    admin_token = _login(client, "admin@iris.gov.in", "Admin@123")
    png = _make_clean_png()

    # Barcode lookup
    bc_res = client.post("/api/v1/consumer/scan", data={"barcode": "8901030895528"})
    assert bc_res.status_code == 200
    assert bc_res.json()["product_name"] == "Herbal Care Shampoo 500ml"
    assert bc_res.json()["category_id"] == "COSMETICS"

    # Image upload consumer scan (gracefully handles OCR unavailable in test container)
    img_res = client.post(
        "/api/v1/consumer/scan",
        files={"file": ("label.png", png, "image/png")},
    )
    assert img_res.status_code == 200
    assert img_res.json()["quality_passed"] is True

    # Consumer complaint submission (unauthenticated)
    comp = client.post(
        "/api/v1/consumer/complaints",
        json={
            "barcode": "8901030895528",
            "product_name": "Herbal Care Shampoo 500ml",
            "field_name": "expiry_date",
            "issue_summary": "Best before date missing on bottle label.",
            "location": "New Delhi",
        },
    )
    assert comp.status_code == 201
    assert comp.json()["status"] == "OPEN"

    # Admin can inspect consumer complaints
    admin_comp = client.get("/api/v1/admin/consumer-complaints", headers={"Authorization": f"Bearer {admin_token}"})
    assert admin_comp.status_code == 200
    assert any(c["id"] == comp.json()["id"] for c in admin_comp.json())
