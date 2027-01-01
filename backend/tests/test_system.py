"""Tests for GET /api/v1/system/info."""

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_system_info_returns_200_and_metadata() -> None:
    response = client.get("/api/v1/system/info")
    assert response.status_code == 200

    body = response.json()
    assert body["application"] == "NEVERFORGET AI API"
    assert body["version"] == "0.1.0"
    assert isinstance(body["environment"], str) and body["environment"]
    assert body["backend_framework"].startswith("FastAPI ")
    assert body["api_version"] == "/api/v1"
    assert isinstance(body["capabilities"], list)


def test_system_info_capabilities_are_honest() -> None:
    response = client.get("/api/v1/system/info")
    assert response.status_code == 200

    capabilities = {
        item["key"]: item["status"] for item in response.json()["capabilities"]
    }
    assert capabilities == {
        "api_foundation": "available",
        "database_persistence": "configured",
        "dataset_management": "configured",
        "experiment_execution": "configured",
        "pytorch_integration": "configured",
        "gpu_execution": "not implemented",
    }
