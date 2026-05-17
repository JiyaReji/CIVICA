"""
Circuit breaker for external services (voice, AI APIs).
When failure rate exceeds threshold, temporarily disable calls to prevent cascading failure.
"""
import time
from threading import Lock
from typing import Callable, TypeVar, Optional

T = TypeVar("T")


class CircuitBreaker:
    """In-memory circuit breaker. Use one instance per service (e.g. voice, groq)."""

    def __init__(
        self,
        failure_threshold: int = 5,
        recovery_timeout_seconds: float = 60.0,
        name: str = "default",
    ):
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout_seconds
        self.name = name
        self._failures = 0
        self._last_failure_time: Optional[float] = None
        self._state = "closed"  # closed, open, half_open
        self._lock = Lock()

    def _now(self) -> float:
        return time.monotonic()

    def call(self, fn: Callable[[], T], fallback: Optional[Callable[[], T]] = None) -> T:
        """
        Execute fn() if circuit is closed or half-open; else raise or return fallback().
        On exception from fn, record failure and re-raise or return fallback().
        """
        with self._lock:
            if self._state == "open":
                if self._last_failure_time and (self._now() - self._last_failure_time) >= self.recovery_timeout:
                    self._state = "half_open"
                else:
                    if fallback is not None:
                        return fallback()
                    raise RuntimeError(f"Circuit breaker [{self.name}] is open")
        try:
            result = fn()
            with self._lock:
                self._failures = 0
                self._state = "closed"
            return result
        except Exception as e:
            with self._lock:
                self._failures += 1
                self._last_failure_time = self._now()
                if self._failures >= self.failure_threshold:
                    self._state = "open"
            if fallback is not None:
                return fallback()
            raise e

    def is_open(self) -> bool:
        with self._lock:
            if self._state == "open":
                if self._last_failure_time and (self._now() - self._last_failure_time) >= self.recovery_timeout:
                    self._state = "half_open"
                    return False
                return True
            return False


# Module-level breakers (lazy-created)
_voice_breaker: Optional[CircuitBreaker] = None
_groq_breaker: Optional[CircuitBreaker] = None
_breaker_lock = Lock()


def get_voice_circuit_breaker(failure_threshold: int = 5, recovery_timeout: float = 60.0) -> CircuitBreaker:
    global _voice_breaker
    with _breaker_lock:
        if _voice_breaker is None:
            _voice_breaker = CircuitBreaker(
                failure_threshold=failure_threshold,
                recovery_timeout_seconds=recovery_timeout,
                name="voice",
            )
        return _voice_breaker


def get_groq_circuit_breaker(failure_threshold: int = 5, recovery_timeout: float = 60.0) -> CircuitBreaker:
    global _groq_breaker
    with _breaker_lock:
        if _groq_breaker is None:
            _groq_breaker = CircuitBreaker(
                failure_threshold=failure_threshold,
                recovery_timeout_seconds=recovery_timeout,
                name="groq",
            )
        return _groq_breaker
