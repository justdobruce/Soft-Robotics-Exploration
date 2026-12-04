"""Ideal planar two-revolute-joint arm. Lengths in metres, angles in radians."""
import numpy as np

EPS = 1e-9


def forward(q1, q2, l1, l2):
    """Return (x, y) in the base coordinate frame."""
    return np.array([
        l1 * np.cos(q1) + l2 * np.cos(q1 + q2),
        l1 * np.sin(q1) + l2 * np.sin(q1 + q2),
    ])


def determinant(q2, l1, l2):
    """Return det(J) in square metres per radian squared."""
    return float(l1 * l2 * np.sin(q2))


def classify_workspace(x, y, l1, l2):
    """Classify one target using an absolute radial tolerance scaled by arm length."""
    radius = np.hypot(x, y)
    inner, outer = abs(l1 - l2), l1 + l2
    tolerance = EPS * outer
    if radius < inner - tolerance:
        return "inner"
    if radius > outer + tolerance:
        return "outer"
    if radius == 0 and l1 == l2:
        return "infinite"
    if min(abs(radius - inner), abs(radius - outer)) <= tolerance:
        return "boundary"
    return "reachable"


def inverse(x, y, l1, l2):
    """Return all distinct finite branches, or one representative for infinite solutions."""
    state = classify_workspace(x, y, l1, l2)
    if state in ("inner", "outer"):
        return []
    if state == "infinite":
        return [(0., np.pi)]
    radius = np.hypot(x, y)
    inner, outer = abs(l1 - l2), l1 + l2
    cosine = (radius**2 - l1**2 - l2**2) / (2 * l1 * l2)
    angle = np.arccos(np.clip(cosine, -1, 1))
    if state == "boundary":
        angle = 0. if radius > (inner + outer) / 2 else np.pi
    solutions = []
    for q2 in [angle] if state == "boundary" else [angle, -angle]:
        q1 = np.arctan2(y, x) - np.arctan2(l2 * np.sin(q2), l1 + l2 * np.cos(q2))
        solutions.append((float(np.arctan2(np.sin(q1), np.cos(q1))), float(q2)))
    return solutions


def analyze(x, y, l1, l2):
    """Summarize each IK result with residual and singularity indicator."""
    solutions = inverse(x, y, l1, l2)
    return {
        "state": classify_workspace(x, y, l1, l2),
        "solutions": solutions,
        "errors": [float(np.linalg.norm(forward(*q, l1, l2) - [x, y])) for q in solutions],
        "determinants": [determinant(q[1], l1, l2) for q in solutions],
    }
