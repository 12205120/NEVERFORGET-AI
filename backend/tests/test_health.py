"""Tests for GET /api/v1/health and route registration."""

from datetime import datetime

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_returns_200_and_expected_fields() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200

    body = response.json()
    assert set(body.keys()) == {
        "status",
        "application",
        "version",
        "api",
        "timestamp",
    }
    assert body["status"] == "healthy"
    assert body["application"] == "NEVERFORGET AI API"
    assert body["version"] == "0.1.0"
    assert body["api"] == "operational"


def test_health_timestamp_is_valid_iso8601_utc() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200

    raw_ts = response.json()["timestamp"]
    assert isinstance(raw_ts, str)
    parsed = datetime.fromisoformat(raw_ts.replace("Z", "+00:00"))
    assert parsed.tzinfo is not None
    assert parsed.utcoffset() is not None
    assert parsed.utcoffset().total_seconds() == 0


def test_health_route_is_registered_under_v1_prefix() -> None:
    openapi_paths = set(app.openapi()["paths"].keys())
    route_paths = {getattr(route, "path", None) for route in app.routes}
    assert "/api/v1/health" in openapi_paths
    assert "/api/v1/system/info" in openapi_paths
    assert "/docs" in route_paths
    assert "/redoc" in route_paths
