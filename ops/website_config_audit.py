#!/usr/bin/env python3
"""Fail-closed pre-deployment audit for the public RF983 website config.js.

This reads local configuration only. It never contacts the configured endpoints
or prints their values. It does not establish DNS, TLS, reachability or playback.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

RESERVED_LABELS = {
    "example", "invalid", "localhost", "test", "local", "internal",
    "your-domain", "your-host", "changeme",
}
LABEL = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$")
EXPECTED_KEYS = {"streamUrl", "apiBaseUrl", "statusPollMs", "contentPollMs"}
SECRET_MARKERS = (
    "icecast://", "source-password", "source_password",
    "rf983_operator_token", "authorization:", "bearer ",
)


class ConfigAuditError(ValueError):
    """Raised when public website configuration cannot be safely audited."""


def _extract_config(source: str) -> dict:
    match = re.search(
        r"window\.RF983_CONFIG\s*=\s*Object\.freeze\s*\(\s*\{(.*?)\}\s*\)\s*;",
        source,
        flags=re.DOTALL,
    )
    if not match:
        raise ConfigAuditError("expected Object.freeze RF983_CONFIG literal was not found")
    body = match.group(1)
    values = {}
    for key in EXPECTED_KEYS:
        found = re.search(
            rf"(?m)^\s*{re.escape(key)}\s*:\s*(\"[^\"]*\"|'[^']*'|\d+)\s*,?\s*$",
            body,
        )
        if found:
            raw = found.group(1)
            values[key] = int(raw) if raw.isdigit() else raw[1:-1]
    present = set(re.findall(r"(?m)^\s*([A-Za-z_$][\w$]*)\s*:", body))
    unknown = present - EXPECTED_KEYS
    missing = EXPECTED_KEYS - present
    if unknown:
        raise ConfigAuditError("public config contains unsupported keys: " + ", ".join(sorted(unknown)))
    if missing:
        raise ConfigAuditError("public config is missing required keys: " + ", ".join(sorted(missing)))
    if set(values) != EXPECTED_KEYS:
        raise ConfigAuditError("public config values must be literal strings or integers")
    return values


def _public_https_url(value: str, expected_path: str) -> tuple[str, str]:
    if not isinstance(value, str) or not value or value != value.strip():
        raise ConfigAuditError("endpoint is blank or contains surrounding whitespace")
    try:
        parsed = urlsplit(value)
        hostname = parsed.hostname
        port = parsed.port
    except ValueError as exc:
        raise ConfigAuditError("endpoint URL is malformed") from exc
    if (parsed.scheme != "https" or not hostname or parsed.username or parsed.password
            or parsed.query or parsed.fragment or port is not None
            or parsed.path != expected_path):
        raise ConfigAuditError("endpoint must be public HTTPS on the canonical path with no credentials, query, fragment or custom port")
    host = hostname.lower().rstrip(".")
    labels = host.split(".")
    if (len(labels) < 2 or any(not LABEL.fullmatch(label) or label in RESERVED_LABELS for label in labels)
            or re.fullmatch(r"\d+(?:\.\d+){3}", host)
            or host.endswith((".local", ".internal", ".invalid", ".example", ".test", ".localhost"))):
        raise ConfigAuditError("endpoint hostname is reserved, local, an IP address or not a public DNS hostname")
    return host, parsed.scheme


def audit_config(path: Path) -> dict:
    try:
        source = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise ConfigAuditError(f"cannot read config file: {exc}") from exc
    lowered = source.lower()
    if any(marker in lowered for marker in SECRET_MARKERS):
        raise ConfigAuditError("public config contains a prohibited credential marker")
    values = _extract_config(source)
    stream_host, _ = _public_https_url(values["streamUrl"], "/stream")
    api_host, _ = _public_https_url(values["apiBaseUrl"], "/")
    if stream_host != api_host:
        raise ConfigAuditError("stream and API endpoints must share the same public hostname")
    for key, minimum, maximum in (
        ("statusPollMs", 5000, 60000),
        ("contentPollMs", 60000, 900000),
    ):
        value = values[key]
        if isinstance(value, bool) or not isinstance(value, int) or not minimum <= value <= maximum:
            raise ConfigAuditError(f"{key} must be between {minimum} and {maximum} milliseconds")
    return {
        "schema_version": 1,
        "config_file": path.name,
        "public_endpoints_configured": True,
        "stream_endpoint_valid": True,
        "api_endpoint_valid": True,
        "same_origin_topology": True,
        "poll_intervals_valid": True,
        "secrets_marker_scan_pass": True,
        "endpoint_values_disclosed": False,
        "network_checks_performed": False,
        "launch_approval": False,
        "limitations": [
            "This is a local config-file audit only; it does not perform DNS, TLS, HTTP, API, audio-decode or listener checks.",
            "A successful result is not production deployment evidence or launch approval.",
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=Path(__file__).resolve().parents[1] / "config.js")
    args = parser.parse_args()
    try:
        report = audit_config(args.config)
    except ConfigAuditError as exc:
        print(json.dumps({
            "schema_version": 1,
            "public_endpoints_configured": False,
            "launch_approval": False,
            "error": str(exc),
        }, ensure_ascii=False, indent=2))
        return 2
    print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
