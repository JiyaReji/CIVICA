"""
In-memory rate limiting middleware. Backward-compatible: when disabled, no-op.
Stricter limit for /api/auth/* to mitigate brute-force.
"""
import time
from collections import defaultdict
from typing import Callable, Optional

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware


class InMemoryRateLimitMiddleware(BaseHTTPMiddleware):
    """Per-client (IP) rate limit. Not distributed - use Redis for multi-instance."""

    def __init__(
        self,
        app,
        requests_per_minute: int = 60,
        auth_requests_per_minute: int = 10,
        enabled: bool = True,
    ):
        super().__init__(app)
        self.rpm = requests_per_minute
        self.auth_rpm = auth_requests_per_minute
        self.enabled = enabled
        self._counts: dict[str, list[float]] = defaultdict(list)

    def _clean_old(self, key: str, window_sec: float = 60.0) -> None:
        now = time.time()
        self._counts[key] = [t for t in self._counts[key] if now - t < window_sec]

    def _is_limit_exceeded(self, client_key: str, path: str) -> bool:
        if not self.enabled:
            return False
        is_auth = path.strip("/").startswith("api/auth")
        limit = self.auth_rpm if is_auth else self.rpm
        self._clean_old(client_key)
        if len(self._counts[client_key]) >= limit:
            return True
        self._counts[client_key].append(time.time())
        return False

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        if not self.enabled:
            return await call_next(request)
        client = request.client
        ip = client.host if client else "unknown"
        path = request.url.path
        key = f"{ip}:{path}"
        if self._is_limit_exceeded(key, path):
            return Response(
                content='{"error":true,"message":"Too many requests. Please try again later."}',
                status_code=429,
                media_type="application/json",
            )
        return await call_next(request)
