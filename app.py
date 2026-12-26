"""Vercel entrypoint: exposes the FastAPI ASGI app named `app`."""

from backend.main import app

__all__ = ["app"]
