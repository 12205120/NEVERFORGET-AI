"""Versioned API routes for the Phase 3.1 Continual Learning Research Engine."""

from fastapi import APIRouter, status

from app.research.registry import (
    get_research_capabilities,
    list_algorithms,
    list_memory_strategies,
    list_metrics,
    list_protocols,
    validate_research_configuration,
)
from app.research.schemas import (
    AlgorithmMetadataResponse,
    BenchmarkProtocolResponse,
    MetricDefinitionResponse,
    ResearchCapabilitiesResponse,
    ResearchConfigValidationRequest,
    ResearchConfigValidationResponse,
)


router = APIRouter(prefix="/research", tags=["Continual Learning Research Engine"])


@router.get(
    "/protocols",
    response_model=list[BenchmarkProtocolResponse],
    status_code=status.HTTP_200_OK,
    summary="List Supported Benchmark Protocols",
)
def get_research_protocols() -> list[BenchmarkProtocolResponse]:
    return [BenchmarkProtocolResponse(**p.to_dict()) for p in list_protocols()]


@router.get(
    "/algorithms",
    response_model=list[AlgorithmMetadataResponse],
    status_code=status.HTTP_200_OK,
    summary="List Registered Continual-Learning Algorithm Metadata",
)
def get_research_algorithms() -> list[AlgorithmMetadataResponse]:
    return [AlgorithmMetadataResponse(**a.to_dict()) for a in list_algorithms()]


@router.get(
    "/capabilities",
    response_model=ResearchCapabilitiesResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Research Engine Capabilities & Metric Contracts",
)
def get_capabilities() -> ResearchCapabilitiesResponse:
    base = get_research_capabilities()
    return ResearchCapabilitiesResponse(
        engine_version=base["engine_version"],
        phase=base["phase"],
        summary=base["summary"],
        components=base["components"],
        metrics=[MetricDefinitionResponse(**m.to_dict()) for m in list_metrics()],
        memory_strategies=[
            {
                "strategy_id": s.strategy_id,
                "name": s.name,
                "description": s.description,
                "requires_sample_storage": s.requires_sample_storage,
                "requires_parameter_snapshot": s.requires_parameter_snapshot,
                "status": s.status.value,
            }
            for s in list_memory_strategies()
        ],
    )


@router.post(
    "/configs/validate",
    response_model=ResearchConfigValidationResponse,
    status_code=status.HTTP_200_OK,
    summary="Validate a Continual-Learning Research Configuration",
)
def validate_config(
    payload: ResearchConfigValidationRequest,
) -> ResearchConfigValidationResponse:
    result = validate_research_configuration(payload.model_dump())
    return ResearchConfigValidationResponse(**result)
