"""The curve of everything that starts and ends softly."""


def smoothstep(x: float) -> float:
    """0 below 0, 1 above 1, smooth between them."""
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)
