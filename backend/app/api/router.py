"""Central API v1 router registration."""

from fastapi import APIRouter

from app.api.routes.datasets import router as datasets_router
from app.api.routes.evaluation import router as evaluation_router
from app.api.routes.experiments import router as experiments_router
from app.api.routes.health import router as health_router
from app.api.routes.model_configurations import router as model_configurations_router
from app.api.routes.research import router as research_router
from app.api.routes.research_records import router as research_records_router
from app.api.routes.runs import router as runs_router
from app.api.routes.sequential_tasks import router as sequential_tasks_router
from app.api.routes.system import router as system_router
from app.api.routes.task_sequences import router as task_sequences_router
from app.api.routes.validation import router as validation_router


api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(system_router)
api_router.include_router(experiments_router)
api_router.include_router(runs_router)
api_router.include_router(task_sequences_router)
api_router.include_router(model_configurations_router)
api_router.include_router(research_records_router)
api_router.include_router(research_router)
api_router.include_router(evaluation_router)
api_router.include_router(validation_router)
api_router.include_router(sequential_tasks_router)
api_router.include_router(datasets_router)
