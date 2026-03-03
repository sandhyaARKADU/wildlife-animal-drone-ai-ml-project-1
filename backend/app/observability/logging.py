"""
Structured Logging - JSON-formatted logging with context
Uses structlog for consistent, queryable logs
"""
import os
import sys
import logging
import json
from typing import Optional
from datetime import datetime

try:
    import structlog
    STRUCTLOG_AVAILABLE = True
except ImportError:
    STRUCTLOG_AVAILABLE = False


def setup_logging(
    log_level: str = "INFO",
    json_format: bool = True,
    log_file: Optional[str] = None,
) -> None:
    """
    Configure structured logging for the application.
    
    Args:
        log_level: Logging level (DEBUG, INFO, WARNING, ERROR)
        json_format: Whether to output JSON (True for production)
        log_file: Optional file path for log output
    """
    level = getattr(logging, log_level.upper(), logging.INFO)
    
    if STRUCTLOG_AVAILABLE:
        _setup_structlog(level, json_format, log_file)
    else:
        _setup_standard_logging(level, log_file)


def _setup_structlog(level: int, json_format: bool, log_file: Optional[str]) -> None:
    """Configure structlog for structured logging"""
    
    # Shared processors
    shared_processors = [
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.UnicodeDecoder(),
    ]
    
    if json_format:
        # JSON format for production (easier to parse)
        renderer = structlog.processors.JSONRenderer()
    else:
        # Pretty format for development
        renderer = structlog.dev.ConsoleRenderer(colors=True)
    
    structlog.configure(
        processors=shared_processors + [
            structlog.stdlib.ProcessorFormatter.wrap_for_formatter,
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )
    
    # Configure standard library logging to use structlog
    formatter = structlog.stdlib.ProcessorFormatter(
        foreign_pre_chain=shared_processors,
        processors=[
            structlog.stdlib.ProcessorFormatter.remove_processors_meta,
            renderer,
        ],
    )
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(formatter)
    
    # Root logger
    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(console_handler)
    root_logger.setLevel(level)
    
    # File handler (optional)
    if log_file:
        file_handler = logging.FileHandler(log_file)
        file_handler.setFormatter(formatter)
        root_logger.addHandler(file_handler)
    
    # Reduce noise from third-party libraries
    logging.getLogger("uvicorn").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)


def _setup_standard_logging(level: int, log_file: Optional[str]) -> None:
    """Fallback to standard logging if structlog not available"""
    
    formatter = logging.Formatter(
        fmt='%(asctime)s | %(levelname)s | %(name)s | %(message)s',
        datefmt='%Y-%m-%dT%H:%M:%S'
    )
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(formatter)
    
    # Root logger
    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(console_handler)
    root_logger.setLevel(level)
    
    # File handler (optional)
    if log_file:
        file_handler = logging.FileHandler(log_file)
        file_handler.setFormatter(formatter)
        root_logger.addHandler(file_handler)


def get_logger(name: str = None):
    """
    Get a logger instance.
    
    Args:
        name: Logger name (typically __name__)
    
    Returns:
        Logger instance (structlog or standard logging)
        
    Note: For standard logging, we wrap the logger to handle keyword arguments properly
    """
    if STRUCTLOG_AVAILABLE:
        return structlog.get_logger(name or "ecoscan")
    else:
        logger = logging.getLogger(name or "ecoscan")
        
        # Create a wrapper class to handle keyword arguments for all logger methods
        class WrappedLogger:
            def __init__(self, logger):
                self.logger = logger
                
            def __getattr__(self, name):
                # Get the original logger method
                attr = getattr(self.logger, name)
                
                def wrapper(msg, *args, **kwargs):
                    if kwargs:
                        # If there are keyword arguments, convert them to JSON string
                        msg = f"{msg} - {json.dumps(kwargs)}"
                    return attr(msg, *args)
                
                return wrapper
                
        return WrappedLogger(logger)


class LogContext:
    """
    Context manager for adding context to logs.
    
    Usage:
        with LogContext(request_id="abc123", user_id="user1"):
            logger.info("Processing request")
    """
    
    def __init__(self, **kwargs):
        self.context = kwargs
        self._token = None
    
    def __enter__(self):
        if STRUCTLOG_AVAILABLE:
            self._token = structlog.contextvars.bind_contextvars(**self.context)
        return self
    
    def __exit__(self, *args):
        if STRUCTLOG_AVAILABLE and self._token:
            structlog.contextvars.unbind_contextvars(*self.context.keys())


def log_event(
    event: str,
    level: str = "info",
    **kwargs
) -> None:
    """
    Log a structured event.
    
    Args:
        event: Event name/description
        level: Log level
        **kwargs: Additional context
    """
    logger = get_logger()
    log_method = getattr(logger, level.lower(), logger.info)
    log_method(event, **kwargs)


def log_exception(
    exception: Exception,
    event: str = "exception_occurred",
    **kwargs
) -> None:
    """
    Log an exception with context.
    
    Args:
        exception: The exception
        event: Event name
        **kwargs: Additional context
    """
    logger = get_logger()
    logger.exception(
        event,
        error_type=type(exception).__name__,
        error_message=str(exception),
        **kwargs
    )
