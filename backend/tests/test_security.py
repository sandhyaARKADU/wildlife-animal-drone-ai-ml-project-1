"""
Tests for Security Features
File validation, authentication, and security utilities
"""
import pytest
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class TestInputValidator:
    """Tests for InputValidator class"""
    
    def test_validate_filename_safe(self):
        """Test safe filename validation"""
        from app.utils.security import InputValidator
        
        # Valid filenames
        assert InputValidator.validate_filename("test.jpg") == "test.jpg"
        assert InputValidator.validate_filename("my-image.png") == "my-image.png"
        assert InputValidator.validate_filename("photo 2024.jpeg") == "photo 2024.jpeg"
    
    def test_validate_filename_sanitizes_unsafe(self):
        """Test filename sanitization"""
        from app.utils.security import InputValidator
        
        # Should sanitize special characters
        result = InputValidator.validate_filename("test<script>.jpg")
        assert "<" not in result
        assert ">" not in result
    
    def test_validate_filename_path_traversal(self):
        """Test path traversal prevention"""
        from app.utils.security import InputValidator
        
        with pytest.raises(ValueError):
            InputValidator.validate_filename("../../../etc/passwd")
        
        with pytest.raises(ValueError):
            InputValidator.validate_filename(".hidden")
    
    def test_validate_image_file_valid(self):
        """Test valid image file validation"""
        from app.utils.security import InputValidator
        
        assert InputValidator.validate_image_file("test.jpg", 1024 * 1024) is True
        assert InputValidator.validate_image_file("test.png", 1024 * 1024) is True
        assert InputValidator.validate_image_file("test.webp", 1024 * 1024) is True
    
    def test_validate_image_file_invalid_extension(self):
        """Test invalid image extension rejection"""
        from app.utils.security import InputValidator
        
        with pytest.raises(ValueError, match="Invalid image format"):
            InputValidator.validate_image_file("test.exe", 1024)
        
        with pytest.raises(ValueError, match="Invalid image format"):
            InputValidator.validate_image_file("test.php", 1024)
    
    def test_validate_image_file_too_large(self):
        """Test image size limit"""
        from app.utils.security import InputValidator
        
        # 60MB is over the 50MB limit
        with pytest.raises(ValueError, match="too large"):
            InputValidator.validate_image_file("test.jpg", 60 * 1024 * 1024)
    
    def test_validate_video_file_valid(self):
        """Test valid video file validation"""
        from app.utils.security import InputValidator
        
        assert InputValidator.validate_video_file("test.mp4", 100 * 1024 * 1024) is True
        assert InputValidator.validate_video_file("test.mov", 100 * 1024 * 1024) is True
    
    def test_validate_video_file_invalid_extension(self):
        """Test invalid video extension rejection"""
        from app.utils.security import InputValidator
        
        with pytest.raises(ValueError, match="Invalid video format"):
            InputValidator.validate_video_file("test.exe", 1024)
    
    def test_magic_number_verification_jpeg(self):
        """Test JPEG magic number verification"""
        from app.utils.security import InputValidator
        
        # Valid JPEG header
        jpeg_data = b'\xff\xd8\xff\xe0\x00\x10JFIF' + b'\x00' * 100
        assert InputValidator.verify_file_magic(jpeg_data, "jpg") is True
        
        # Invalid data for JPEG
        fake_data = b'NOT A JPEG FILE' + b'\x00' * 100
        assert InputValidator.verify_file_magic(fake_data, "jpg") is False
    
    def test_magic_number_verification_png(self):
        """Test PNG magic number verification"""
        from app.utils.security import InputValidator
        
        # Valid PNG header
        png_data = b'\x89PNG\r\n\x1a\n' + b'\x00' * 100
        assert InputValidator.verify_file_magic(png_data, "png") is True
    
    def test_detect_file_type(self):
        """Test file type detection"""
        from app.utils.security import InputValidator
        
        # JPEG detection
        jpeg_data = b'\xff\xd8\xff\xe0\x00\x10JFIF' + b'\x00' * 100
        assert InputValidator.detect_file_type(jpeg_data) in ["jpg", "jpeg"]
        
        # PNG detection
        png_data = b'\x89PNG\r\n\x1a\n' + b'\x00' * 100
        assert InputValidator.detect_file_type(png_data) == "png"
    
    def test_get_file_type(self):
        """Test file type classification"""
        from app.utils.security import InputValidator
        
        assert InputValidator.get_file_type("photo.jpg") == "image"
        assert InputValidator.get_file_type("photo.png") == "image"
        assert InputValidator.get_file_type("video.mp4") == "video"
        assert InputValidator.get_file_type("document.pdf") == "unknown"
    
    def test_sanitize_string(self):
        """Test string sanitization"""
        from app.utils.security import InputValidator
        
        # Normal string
        assert InputValidator.sanitize_string("Hello World") == "Hello World"
        
        # Null bytes removed
        result = InputValidator.sanitize_string("Hello\x00World")
        assert "\x00" not in result
        
        # Truncation
        long_string = "A" * 2000
        result = InputValidator.sanitize_string(long_string, max_length=100)
        assert len(result) == 100


class TestRateLimiter:
    """Tests for rate limiter"""
    
    def test_rate_limiter_allows_requests(self):
        """Test rate limiter allows requests under limit"""
        from app.utils.security import RateLimiter
        
        limiter = RateLimiter(requests_per_minute=10)
        
        # First few requests should be allowed
        for i in range(5):
            assert limiter.is_allowed(f"test_key_{i}") is True
    
    def test_rate_limiter_blocks_excess(self):
        """Test rate limiter blocks excess requests"""
        from app.utils.security import RateLimiter
        
        limiter = RateLimiter(requests_per_minute=3)
        key = "test_block_key"
        
        # First 3 should be allowed
        assert limiter.is_allowed(key) is True
        assert limiter.is_allowed(key) is True
        assert limiter.is_allowed(key) is True
        
        # 4th should be blocked
        assert limiter.is_allowed(key) is False
    
    def test_rate_limiter_get_remaining(self):
        """Test remaining requests count"""
        from app.utils.security import RateLimiter
        
        limiter = RateLimiter(requests_per_minute=10)
        key = "remaining_test_key"
        
        assert limiter.get_remaining(key) == 10
        limiter.is_allowed(key)
        assert limiter.get_remaining(key) == 9


class TestSecurityFunctions:
    """Tests for security utility functions"""
    
    def test_generate_secure_token(self):
        """Test secure token generation"""
        from app.utils.security import generate_secure_token
        
        token1 = generate_secure_token()
        token2 = generate_secure_token()
        
        # Tokens should be unique
        assert token1 != token2
        
        # Tokens should have minimum length
        assert len(token1) > 20
    
    def test_password_hashing(self):
        """Test password hashing and verification"""
        from app.utils.security import hash_password, verify_password
        
        password = "SecurePassword123!"
        hashed = hash_password(password)
        
        # Hash should be different from password
        assert hashed != password
        
        # Verification should work
        assert verify_password(password, hashed) is True
        assert verify_password("WrongPassword", hashed) is False


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
