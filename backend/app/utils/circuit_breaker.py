"""
Circuit breaker for external services (LLM, Stripe, storage).
Prevents cascading failures by failing fast when a service is unhealthy.
"""
import threading
import time
from enum import Enum
from typing import Callable, TypeVar, Dict, Optional

T = TypeVar("T")


class CircuitState(str, Enum):
    CLOSED = "closed"       # Normal; failures are counted
    OPEN = "open"           # Failing fast; no calls
    HALF_OPEN = "half_open"  # One trial call allowed


class CircuitOpenError(Exception):
    """Raised when the circuit is open and the call is rejected."""
    def __init__(self, name: str, message: Optional[str] = None):
        self.circuit_name = name
        super().__init__(message or f"Circuit '{name}' is open; service temporarily unavailable")


class CircuitBreaker:
    """
    In-memory circuit breaker with failure threshold and recovery timeout.
    Thread-safe.
    """

    def __init__(
        self,
        name: str,
        failure_threshold: int = 5,
        recovery_timeout: float = 60.0,
        window_seconds: Optional[float] = None,
    ):
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.window_seconds = window_seconds  # None = count all failures (no window)
        self._state = CircuitState.CLOSED
        self._failures: list = []  # timestamps
        self._last_open_time: Optional[float] = None
        self._lock = threading.Lock()

    def _now(self) -> float:
        return time.monotonic()

    def _trim_failures(self) -> None:
        if self.window_seconds is None:
            return
        cutoff = self._now() - self.window_seconds
        self._failures = [t for t in self._failures if t >= cutoff]

    def call(self, fn: Callable[[], T]) -> T:
        """
        Execute fn through the circuit. Raises CircuitOpenError when open.
        On failure, records the failure and may open the circuit.
        """
        with self._lock:
            now = self._now()
            self._trim_failures()

            if self._state == CircuitState.OPEN:
                if self._last_open_time is None or (now - self._last_open_time) < self.recovery_timeout:
                    raise CircuitOpenError(self.name)
                self._state = CircuitState.HALF_OPEN

            # CLOSED or HALF_OPEN: allow the call
        try:
            result = fn()
            with self._lock:
                if self._state == CircuitState.HALF_OPEN:
                    self._state = CircuitState.CLOSED
                    self._failures = []
                return result
        except Exception:
            with self._lock:
                self._failures.append(self._now())
                self._trim_failures()
                if len(self._failures) >= self.failure_threshold:
                    self._state = CircuitState.OPEN
                    self._last_open_time = self._now()
                raise

    @property
    def state(self) -> CircuitState:
        with self._lock:
            return self._state

    def reset(self) -> None:
        """Force circuit to closed and clear failure count."""
        with self._lock:
            self._state = CircuitState.CLOSED
            self._failures = []
            self._last_open_time = None


# Registry of named circuits (one per service or per provider)
_circuits: Dict[str, CircuitBreaker] = {}
_registry_lock = threading.Lock()


def get_circuit(
    name: str,
    failure_threshold: int = 5,
    recovery_timeout: float = 60.0,
    window_seconds: Optional[float] = 120.0,
) -> CircuitBreaker:
    """Get or create a circuit breaker by name."""
    with _registry_lock:
        if name not in _circuits:
            _circuits[name] = CircuitBreaker(
                name=name,
                failure_threshold=failure_threshold,
                recovery_timeout=recovery_timeout,
                window_seconds=window_seconds,
            )
        return _circuits[name]
