class StarMeshError(Exception):
    """Base error for the staged Python SDK."""


class NotImplementedStarMeshError(StarMeshError):
    """Raised by placeholder SDK surfaces."""

