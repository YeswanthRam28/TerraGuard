"""
TerraGuard — Confidence Score Detection Engine
No ML library — pure deterministic weighted scoring.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

# Import is lazy to avoid circular imports; we accept the payload as a plain object
# or as a Pydantic model — both will work with getattr-style access.


def calculate_confidence(payload: Any) -> dict[str, Any]:
    """
    Compute a mining-activity confidence score from a validated ESP32 payload.

    Scoring weights (max 100):
      +35  Vibration magnitude > 1.8 g
      +25  PIR motion detected
      +20  Ultrasonic object within 500 cm
      +10  LDR confirms darkness
      +10  UTC hour between 22:00 and 05:00 (inclusive)

    Returns a dict with: confidence, risk_level, reasons, alert, action.
    """
    score: int = 0
    reasons: list[str] = []

    # ── Vibration check (+35) ────────────────────────────────────────────────
    magnitude: float = payload.vibration.magnitude
    if magnitude > 1.8:
        score += 35
        reasons.append(f"Vibration magnitude {magnitude:.2f}g exceeds 1.8g threshold")

    # ── Motion check (+25) ───────────────────────────────────────────────────
    if payload.motion.pir_status == 1:
        score += 25
        reasons.append("Motion detected on riverbank")

    # ── Proximity check (+20) ────────────────────────────────────────────────
    distance: float = payload.proximity.distance_cm
    if distance < 500:
        score += 20
        reasons.append(f"Vehicle/object detected at {distance:.1f} cm")

    # ── Darkness check (+10) ─────────────────────────────────────────────────
    if payload.light.is_dark:
        score += 10
        reasons.append("Nighttime operation confirmed by LDR")

    # ── Time-of-night check (+10) ────────────────────────────────────────────
    hour: int = payload.device.timestamp.hour
    if hour >= 22 or hour <= 5:
        score += 10
        reasons.append(f"Suspicious operating hour: {hour:02d}:00 UTC")

    # ── Risk level mapping ───────────────────────────────────────────────────
    if score >= 86:
        risk_level = "CRITICAL"
    elif score >= 61:
        risk_level = "HIGH"
    elif score >= 31:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    alert_triggered: bool = score >= 61
    buzzer: bool = risk_level in ("HIGH", "CRITICAL")

    return {
        "confidence": score,
        "risk_level": risk_level,
        "reasons": reasons,
        "alert": alert_triggered,
        "action": {
            "buzzer": buzzer,
            "notify_officer": alert_triggered,
            "log_evidence": alert_triggered,
        },
    }
