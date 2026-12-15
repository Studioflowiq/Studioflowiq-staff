"""Reject missing or masked Maestro inputs without printing account values."""
import os
import re
import sys


def masked(value):
    normalized = value.strip().lower()
    return normalized in {"<redacted>", "[redacted]", "redacted", "<secret>", "[secret]"} or bool(
        re.fullmatch(r"[•*]{3,}", normalized)
    )


email = os.environ.get("MAESTRO_REVIEW_EMAIL", "")
password = os.environ.get("MAESTRO_REVIEW_PASSWORD", "")
if not email or not password or masked(email) or masked(password):
    sys.exit("Authenticated verification blocked: review credentials are missing or masked placeholders. Enter the actual values securely in the Expo preview environment, or run controls with run_authenticated=false.")
if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
    sys.exit("Authenticated verification blocked: the configured review email is not a complete email address. Its value is not displayed.")
print("Review credential preflight passed. Values are not displayed; authentication still requires the device test.")
