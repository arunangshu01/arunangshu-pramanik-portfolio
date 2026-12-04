import asyncio
import time

import httpx
from fastapi import APIRouter, HTTPException, Response
from model.base_models_projects import Project
from source.projects_extract import ProjectsGenerator

router = APIRouter(tags=['Projects'])


@router.get('/projects', response_model=list[Project])
def fetch_projects():
    return ProjectsGenerator().display_projects()


HEALTH_URLS = {
    'mahakal': 'https://mahakal.arunangshupramanik.com/mahakal/api/v1/health',
    'doppel': 'https://doppel.arunangshupramanik.com/doppel/api/v1/health',
    'flowbench': 'https://flowbench.arunangshupramanik.com/flowbench/api/v1/health',
    'ask-the-multiverse': 'https://multiverse.arunangshupramanik.com/multiverse/api/v1/health',
}
_health_cache = {}
_health_locks = {}


@router.get('/projects/{project_id}/health')
async def project_health(project_id: str, response: Response):
    if project_id not in HEALTH_URLS:
        raise HTTPException(status_code=404, detail='No health endpoint for this project.')
    response.headers['Cache-Control'] = 'no-store'
    lock = _health_locks.setdefault(project_id, asyncio.Lock())
    async with lock:
        cached = _health_cache.get(project_id)
        if cached and time.monotonic() - cached[0] < 60:
            return cached[1]
        result = {'status': 'unknown', 'response_ms': None}
        started = time.monotonic()
        try:
            async with httpx.AsyncClient(timeout=15, follow_redirects=False) as client:
                upstream = await client.get(HEALTH_URLS[project_id])
                if upstream.status_code == 200 and str(upstream.json().get('status', '')).lower() in ('ok', 'healthy'):
                    result = {'status': 'up', 'response_ms': max(1, round((time.monotonic() - started) * 1000))}
        except (httpx.HTTPError, ValueError, AttributeError):
            pass
        _health_cache[project_id] = (time.monotonic(), result)
        return result
