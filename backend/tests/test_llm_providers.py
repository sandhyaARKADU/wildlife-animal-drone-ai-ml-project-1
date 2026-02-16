"""
Tests for Multi-Provider LLM Service
Provider management and fallback behavior
"""
import pytest
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class TestLLMResponse:
    """Tests for LLMResponse dataclass"""
    
    def test_response_creation(self):
        """Test LLM response creation"""
        from app.services.llm.multi_provider import LLMResponse
        
        response = LLMResponse(
            success=True,
            provider="gemini",
            content={"text": "Test content"},
            latency_ms=150.0
        )
        
        assert response.success is True
        assert response.provider == "gemini"
        assert response.content["text"] == "Test content"
        assert response.latency_ms == 150.0
    
    def test_failed_response(self):
        """Test failed LLM response"""
        from app.services.llm.multi_provider import LLMResponse
        
        response = LLMResponse(
            success=False,
            provider="openai",
            content={},
            error="API key not configured"
        )
        
        assert response.success is False
        assert response.error == "API key not configured"


class TestGeminiProvider:
    """Tests for Gemini provider"""
    
    def test_provider_not_configured(self):
        """Test provider when not configured"""
        from app.services.llm.multi_provider import GeminiProvider
        
        # Create provider (will use env var which may not be set)
        provider = GeminiProvider()
        
        # Check if configured status is consistent
        if not provider.is_configured:
            result = provider.analyze_image(b"test", "test prompt")
            assert result.success is False
            assert "not configured" in result.error.lower()
    
    def test_provider_name(self):
        """Test provider name"""
        from app.services.llm.multi_provider import GeminiProvider
        
        provider = GeminiProvider()
        assert provider.name == "gemini"


class TestOpenAIProvider:
    """Tests for OpenAI provider"""
    
    def test_provider_not_configured(self):
        """Test provider when not configured"""
        from app.services.llm.multi_provider import OpenAIProvider
        
        provider = OpenAIProvider()
        
        if not provider.is_configured:
            result = provider.analyze_image(b"test", "test prompt")
            assert result.success is False
            assert "not configured" in result.error.lower()
    
    def test_provider_name(self):
        """Test provider name"""
        from app.services.llm.multi_provider import OpenAIProvider
        
        provider = OpenAIProvider()
        assert provider.name == "openai"


class TestAnthropicProvider:
    """Tests for Anthropic provider"""
    
    def test_provider_not_configured(self):
        """Test provider when not configured"""
        from app.services.llm.multi_provider import AnthropicProvider
        
        provider = AnthropicProvider()
        
        if not provider.is_configured:
            result = provider.analyze_image(b"test", "test prompt")
            assert result.success is False
            assert "not configured" in result.error.lower()
    
    def test_provider_name(self):
        """Test provider name"""
        from app.services.llm.multi_provider import AnthropicProvider
        
        provider = AnthropicProvider()
        assert provider.name == "anthropic"


class TestMultiProviderLLMService:
    """Tests for MultiProviderLLMService"""
    
    def test_service_creation(self):
        """Test service initialization"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        service = MultiProviderLLMService()
        
        assert service is not None
        assert "gemini" in service.providers
        assert "openai" in service.providers
        assert "anthropic" in service.providers
    
    def test_get_configured_providers(self):
        """Test getting configured providers"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        service = MultiProviderLLMService()
        configured = service.get_configured_providers()
        
        # Should be a list
        assert isinstance(configured, list)
    
    def test_primary_provider_setting(self):
        """Test primary provider configuration"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        service = MultiProviderLLMService(primary_provider="openai")
        assert service.primary == "openai"
        
        # Fallback should not include primary
        assert "openai" not in service.fallback_order
    
    def test_fallback_order_setting(self):
        """Test fallback order configuration"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        service = MultiProviderLLMService(
            primary_provider="gemini",
            fallback_providers=["anthropic", "openai"]
        )
        
        assert service.fallback_order == ["anthropic", "openai"]
    
    def test_fallback_disabled(self):
        """Test with fallback disabled"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        service = MultiProviderLLMService(enable_fallback=False)
        assert service.enable_fallback is False
    
    def test_detection_prompt_building(self):
        """Test detection prompt building"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        service = MultiProviderLLMService()
        prompt = service._build_detection_prompt(
            sensitivity="medium",
            include_text=True,
            detailed=True
        )
        
        assert "Analyze" in prompt
        assert "objects" in prompt.lower()
    
    def test_detection_schema(self):
        """Test detection schema structure"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        service = MultiProviderLLMService()
        schema = service._get_detection_schema()
        
        assert schema["type"] == "object"
        assert "properties" in schema
        assert "scene_brief" in schema["properties"]
        assert "bounding_boxes" in schema["properties"]
    
    def test_no_providers_configured(self):
        """Test behavior when no providers are configured"""
        from app.services.llm.multi_provider import MultiProviderLLMService
        
        # This depends on environment - just ensure it doesn't crash
        service = MultiProviderLLMService()
        
        # If no providers configured, should return error
        if not service.get_configured_providers():
            result = service.analyze_image(b"test data", "test prompt")
            assert result.success is False


class TestLLMProviderEnum:
    """Tests for LLMProvider enum"""
    
    def test_provider_values(self):
        """Test provider enum values"""
        from app.services.llm.multi_provider import LLMProvider
        
        assert LLMProvider.GEMINI.value == "gemini"
        assert LLMProvider.OPENAI.value == "openai"
        assert LLMProvider.ANTHROPIC.value == "anthropic"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
