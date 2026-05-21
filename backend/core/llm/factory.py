import os
from typing import Dict, List
from langchain_core.language_models import BaseChatModel
from langchain_google_genai import ChatGoogleGenerativeAI


AVAILABLE_MODELS = {
    "gemini": [
        "gemini-2.5-flash",      # Latest, highest capability
        "gemini-2.5-flash-lite", # Lightweight version of 2.5-flash (default)
        "gemini-2.0-flash",      # Fast, balanced
        "gemini-2.0-flash-lite", # Lightest 2.0 model
    ]
}


def get_available_models() -> Dict[str, List[str]]:
    """Return available models by provider."""
    return AVAILABLE_MODELS.copy()


def create_llm(provider: str = "gemini", model: str = "gemini-2.5-flash-lite", **kwargs) -> BaseChatModel:
    """Factory method to create LLM instance based on provider.

    Args:
        provider: LLM provider name ('gemini', 'huggingface', 'ollama', etc.)
        model: Model name/identifier
        **kwargs: Additional arguments passed to the LLM constructor

    Returns:
        BaseChatModel instance

    Raises:
        ValueError: If provider or model is not supported
        RuntimeError: If required API keys are missing
    """
    if provider == "gemini":
        return _create_gemini_llm(model, **kwargs)
    elif provider == "huggingface":
        raise NotImplementedError("HuggingFace support coming soon")
    elif provider == "ollama":
        raise NotImplementedError("Ollama support coming soon")
    elif provider == "openai":
        raise NotImplementedError("OpenAI support coming soon")
    elif provider == "anthropic":
        raise NotImplementedError("Anthropic support coming soon")
    else:
        raise ValueError(f"Unknown LLM provider: {provider}. Supported: {list(AVAILABLE_MODELS.keys())}")


def _create_gemini_llm(model: str, **kwargs) -> ChatGoogleGenerativeAI:
    """Create Google Gemini LLM instance."""
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GOOGLE_API_KEY environment variable")

    # Set temperature if not provided
    if "temperature" not in kwargs:
        kwargs["temperature"] = 0.3

    return ChatGoogleGenerativeAI(
        model=model,
        google_api_key=api_key,
        **kwargs
    )


def validate_provider_config(provider: str) -> bool:
    """Validate that provider has required configuration.

    Args:
        provider: Provider name

    Returns:
        True if provider is configured, False otherwise

    Raises:
        RuntimeError: If provider requires config but is missing it
    """
    if provider == "gemini":
        if not os.getenv("GOOGLE_API_KEY"):
            raise RuntimeError("GOOGLE_API_KEY environment variable is required for Gemini")
        return True
    elif provider in ["huggingface", "ollama", "openai", "anthropic"]:
        return False  # Not yet implemented
    else:
        raise ValueError(f"Unknown provider: {provider}")
