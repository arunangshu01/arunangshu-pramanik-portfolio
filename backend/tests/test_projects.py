import json
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest
from pydantic import ValidationError
from model.base_models_projects import ProjectList
import source.projects_extract as projects_source


def project(**changes):
    return {"id": "demo", "name": "Demo", "description": "A project overview.",
            "technologies": ["React"], **changes}


def test_projects_endpoint_serves_newest_first(client, api_base):
    response = client.get(f"{api_base}/projects")
    assert response.status_code == 200
    data = response.json()
    assert [entry["id"] for entry in data] == ["ask-the-multiverse", "flowbench", "doppel", "mahakal"]
    newest = data[0]
    assert newest["name"] == "Ask the Multiverse - cited Marvel multiverse Q&A"
    assert newest["live_url"] == "https://multiverse.arunangshupramanik.com/"
    assert newest["github_url"] == "https://github.com/arunangshu01/ask-the-multiverse"
    assert newest["status"] == "live" and newest["featured"] is True and newest["current"] is True
    assert newest["image"] == "/ask-the-multiverse-preview.png"
    assert newest["preview_enabled"] is True
    assert len(newest["highlights"]) == 6
    disclaimer = "Fan-made project. Not affiliated with or endorsed by Marvel or Disney."
    assert disclaimer in newest["description"] and disclaimer in newest["case_study"]["outcome"]
    assert newest["case_study"]["problem"] and newest["case_study"]["approach"]
    assert all(entry["duration"] for entry in data)


def test_projects_endpoint_serves_mahakal(client, api_base):
    data = client.get(f"{api_base}/projects").json()
    mahakal = next(entry for entry in data if entry["id"] == "mahakal")
    assert "GPT-OSS 120B" in mahakal["description"]
    assert mahakal["highlights"]
    assert mahakal["image"] == "/mahakal-preview.png"
    assert mahakal["preview_enabled"] is True
    assert mahakal["case_study"]["problem"]
    assert mahakal["case_study"]["decisions"]


def test_project_links_can_be_absent_and_order_is_preserved(client, api_base, tmp_path, monkeypatch):
    path = tmp_path / "projects.json"
    path.write_text(json.dumps([project(id="second"), project(id="first")]))
    monkeypatch.setattr(projects_source, "projects_file", str(path))
    response = client.get(f"{api_base}/projects")
    assert response.status_code == 200
    assert [entry["id"] for entry in response.json()] == ["second", "first"]
    assert response.json()[0]["github_url"] is None
    path.write_text("[]")
    assert client.get(f"{api_base}/projects").json() == []


@pytest.mark.parametrize("changes", [
    {"live_url": "javascript:alert(1)"}, {"github_url": "file:///etc/passwd"},
    {"image": "//untrusted.test/image.png"}, {"image": "data:image/svg+xml,test"},
    {"image": "/\\untrusted.test/image.png"}, {"status": "unknown"},
    {"id": "unsafe id"}, {"technologies": []}, {"duration": ""}, {"duration": "x" * 61},
    {"case_study": {"problem": "x" * 1001, "approach": ["ok"]}},
    {"case_study": {"problem": "ok", "approach": []}},
    {"case_study": {"problem": "ok", "approach": ["a"], "unknown": 1}},
])
def test_project_validation(changes):
    with pytest.raises(ValidationError):
        ProjectList.model_validate([project(**changes)])


def test_duplicate_ids_are_rejected():
    with pytest.raises(ValidationError):
        ProjectList.model_validate([project(), project()])


@pytest.mark.parametrize("content", ["{bad json", '[{"name":"Missing fields"}]'])
def test_invalid_project_data_returns_safe_error(client, api_base, tmp_path, monkeypatch, content):
    path = tmp_path / "projects.json"
    path.write_text(content)
    monkeypatch.setattr(projects_source, "projects_file", str(path))
    response = client.get(f"{api_base}/projects")
    assert response.status_code == 422
    assert response.json()["detail"]["error_message"] == "Project information is currently unavailable."
    assert str(path) not in response.text


@pytest.mark.parametrize('status,body,expected', [
    (200, {'status': 'ok'}, 'up'), (200, {'status': 'OK'}, 'up'),
    (503, {'status': 'ok'}, 'unknown'), (302, {}, 'unknown'),
    (200, {'status': 'error'}, 'unknown'), (200, [], 'unknown'),
])
def test_project_health_is_bounded_cached_and_honest(client, api_base, status, body, expected):
    from routers import projects
    upstream = MagicMock(status_code=status)
    upstream.json.return_value = body
    http = AsyncMock()
    http.get.return_value = upstream
    with patch.object(projects, '_health_cache', {}), patch.object(projects, '_health_locks', {}), \
            patch.object(projects.httpx, 'AsyncClient') as factory:
        factory.return_value.__aenter__.return_value = http
        response = client.get(f'{api_base}/projects/mahakal/health')
        data = response.json()
        assert data['status'] == expected
        assert (data['response_ms'] >= 1) if expected == 'up' else data['response_ms'] is None
        assert response.headers['Cache-Control'] == 'no-store'
        assert client.get(f'{api_base}/projects/mahakal/health').json() == data
        http.get.assert_awaited_once_with(projects.HEALTH_URLS['mahakal'])
        assert client.get(f'{api_base}/projects/arbitrary/health').status_code == 404
        http.get.assert_awaited_once()


def test_project_health_timeout_is_unknown(client, api_base):
    from routers import projects
    http = AsyncMock()
    http.get.side_effect = httpx.ReadTimeout('timeout')
    with patch.object(projects, '_health_cache', {}), patch.object(projects, '_health_locks', {}), \
            patch.object(projects.httpx, 'AsyncClient') as factory:
        factory.return_value.__aenter__.return_value = http
        assert client.get(f'{api_base}/projects/doppel/health').json() == {
            'status': 'unknown', 'response_ms': None}


def test_assistant_keeps_every_project_case_study_in_context():
    from source import ask_assistant as assistant
    context = assistant._load_context()
    with open(projects_source.projects_file) as handle:
        projects = json.load(handle)
    for entry in projects:
        assert entry['id'] in context
        assert json.dumps(entry['case_study'], separators=(',', ':')) in context
        assert json.dumps(entry['highlights'], separators=(',', ':')) in context
    assert '[personal_info.json]' in context
    assert '[awards_recognitions.json]' in context
    assert 'Do not use outside knowledge' in context
