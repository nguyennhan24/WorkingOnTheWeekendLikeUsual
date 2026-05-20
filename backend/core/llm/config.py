from pydantic import BaseModel, field_validator
from typing import Optional
from .factory import AVAILABLE_MODELS


class LLMConfig(BaseModel):
    """LLM configuration with validation."""

    provider: str = "gemini"
    model: str = "gemini-2.5-flash-lite"

    @field_validator("provider")
    @classmethod
    def validate_provider(cls, v: str) -> str:
        """Validate provider is known."""
        supported_providers = ["gemini", "huggingface", "ollama", "openai", "anthropic"]
        if v not in supported_providers:
            raise ValueError(f"Unknown provider: {v}. Supported: {supported_providers}")
        return v

    @field_validator("model")
    @classmethod
    def validate_model(cls, v: str, info) -> str:
        """Validate model is available for provider."""
        provider = info.data.get("provider", "gemini")
        if provider in AVAILABLE_MODELS:
            if v not in AVAILABLE_MODELS[provider]:
                available = AVAILABLE_MODELS[provider]
                raise ValueError(f"Unknown model '{v}' for provider '{provider}'. Available: {available}")
        return v
