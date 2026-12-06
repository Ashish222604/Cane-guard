"""Lightweight OpenCV-based image quality checks."""

from __future__ import annotations

import cv2
import numpy as np


def assess_image_quality(image_bytes: bytes) -> dict:
    array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if image is None:
        return {
            "ok": False,
            "lighting": False,
            "focus": False,
            "leaf_detected": False,
            "brightness": 0.0,
            "sharpness": 0.0,
            "green_ratio": 0.0,
            "message": "The uploaded file could not be read as an image.",
        }

    max_dim = 640
    height, width = image.shape[:2]
    scale = min(1.0, max_dim / max(height, width))
    if scale < 1.0:
        image = cv2.resize(image, (int(width * scale), int(height * scale)), interpolation=cv2.INTER_AREA)

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

    brightness = float(gray.mean())
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    lower = np.array([20, 20, 20], dtype=np.uint8)
    upper = np.array([100, 255, 255], dtype=np.uint8)
    green_mask = cv2.inRange(hsv, lower, upper)
    green_ratio = float((green_mask > 0).mean())

    lighting = 45.0 <= brightness <= 235.0
    # Laplacian variance drops sharply after downscaling to 640 px. A threshold
    # of 20 still rejects clearly blurred uploads while accepting typical phone
    # photos of leaf surfaces.
    focus = sharpness >= 20.0
    leaf_detected = green_ratio >= 0.08

    issues = []
    if not lighting:
        issues.append("lighting looks too dark or too bright")
    if not focus:
        issues.append("the image looks blurry")
    if not leaf_detected:
        issues.append("a sugarcane leaf was not clearly detected")

    ok = lighting and focus and leaf_detected
    message = (
        "Image quality looks good for analysis."
        if ok
        else "Image quality check failed: " + ", ".join(issues) + "."
    )

    return {
        "ok": ok,
        "lighting": lighting,
        "focus": focus,
        "leaf_detected": leaf_detected,
        "brightness": round(brightness, 2),
        "sharpness": round(sharpness, 2),
        "green_ratio": round(green_ratio, 4),
        "message": message,
    }
