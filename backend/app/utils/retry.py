"""
Retry utilities for external API and storage calls.
Uses tenacity for exponential backoff on transient failures.
"""
from typing import Callable, TypeVar
from functools import wraps

T = TypeVar("T")

# Transient exceptions we retry (network, timeout, rate limit, 5xx)
def _is_retryable(exc: BaseException) -> bool:
    if isinstance(exc, (ConnectionError, TimeoutError, OSError)):
        return True
    name = type(exc).__name__
    msg = str(exc).lower()
    # HTTP/client errors that are worth retrying
    if "timeout" in msg or "connection" in msg or "rate limit" in msg:
        return True
    if "429" in msg or "503" in msg or "502" in msg or "504" in msg:
        return True
    # Stripe
    if name in ("APIConnectionError", "RateLimitError"):
        return True
    # Boto3 ClientError with 5xx or 429
    if name == "ClientError":
        if "500" in msg or "502" in msg or "503" in msg or "429" in msg:
            return True
    return False


def with_retry(
    max_attempts: int = 3,
    min_wait: float = 1.0,
    max_wait: float = 10.0,
):
    """
    Decorator that retries the function on transient failures with exponential backoff.
    Use on methods that call external APIs (LLM, Stripe, S3, etc.).
    """
    try:
        from tenacity import (
            retry,
            stop_after_attempt,
            wait_exponential,
            retry_if_exception,
        )
    except ImportError:
        def noop_decorator(f: Callable[..., T]) -> Callable[..., T]:
            return f
        return noop_decorator

    def decorator(f: Callable[..., T]) -> Callable[..., T]:
        @wraps(f)
        def wrapper(*args, **kwargs) -> T:
            r = retry(
                stop=stop_after_attempt(max_attempts),
                wait=wait_exponential(multiplier=1, min=min_wait, max=max_wait),
                retry=retry_if_exception(_is_retryable),
                reraise=True,
            )
            return r(f)(*args, **kwargs)
        return wrapper
    return decorator


def call_with_retry(
    fn: Callable[[], T],
    max_attempts: int = 3,
    min_wait: float = 1.0,
    max_wait: float = 10.0,
) -> T:
    """
    Run a callable with retry. Useful when the call is inside a try/except
    and you cannot decorate the method.
    """
    try:
        from tenacity import (
            Retrying,
            stop_after_attempt,
            wait_exponential,
            retry_if_exception,
        )
    except ImportError:
        return fn()

    for attempt in Retrying(
        stop=stop_after_attempt(max_attempts),
        wait=wait_exponential(multiplier=1, min=min_wait, max=max_wait),
        retry=retry_if_exception(_is_retryable),
        reraise=True,
    ):
        with attempt:
            return fn()
