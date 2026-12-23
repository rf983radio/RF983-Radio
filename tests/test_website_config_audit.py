import tempfile
import unittest
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ops"))

from website_config_audit import ConfigAuditError, audit_config

VALID = """window.RF983_CONFIG = Object.freeze({
  streamUrl: "https://radio.station.org/stream",
  apiBaseUrl: "https://radio.station.org/",
  statusPollMs: 15000,
  contentPollMs: 300000
});
"""


class WebsiteConfigAuditTests(unittest.TestCase):
    def audit(self, source):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "config.js"
            path.write_text(source, encoding="utf-8")
            return audit_config(path)

    def test_valid_same_origin_public_config_passes_without_disclosing_urls(self):
        report = self.audit(VALID)
        self.assertTrue(report["public_endpoints_configured"])
        self.assertTrue(report["same_origin_topology"])
        self.assertFalse(report["endpoint_values_disclosed"])
        self.assertFalse(report["network_checks_performed"])
        self.assertFalse(report["launch_approval"])

    def test_blank_default_endpoints_fail_closed(self):
        source = VALID.replace("https://radio.station.org/stream", "").replace(
            "https://radio.station.org/", ""
        )
        with self.assertRaises(ConfigAuditError):
            self.audit(source)

    def test_different_origins_are_rejected(self):
        source = VALID.replace('apiBaseUrl: "https://radio.station.org/"', 'apiBaseUrl: "https://api.radio.station.org/"')
        with self.assertRaisesRegex(ConfigAuditError, "same public hostname"):
            self.audit(source)

    def test_http_and_noncanonical_paths_are_rejected(self):
        with self.assertRaises(ConfigAuditError):
            self.audit(VALID.replace("https://radio.station.org/stream", "http://radio.station.org/stream"))
        with self.assertRaises(ConfigAuditError):
            self.audit(VALID.replace("https://radio.station.org/stream", "https://radio.station.org/live"))

    def test_reserved_or_ip_hosts_are_rejected(self):
        for host in ("radio.example.invalid", "127.0.0.1", "radio.local"):
            with self.subTest(host=host):
                with self.assertRaises(ConfigAuditError):
                    self.audit(VALID.replace("radio.station.org", host))

    def test_credentials_query_fragment_and_custom_port_are_rejected(self):
        for value in (
            "https://user:pass@radio.station.org/stream",
            "https://radio.station.org:8443/stream",
            "https://radio.station.org/stream?token=x",
            "https://radio.station.org/stream#frag",
        ):
            with self.subTest(value=value):
                with self.assertRaises(ConfigAuditError):
                    self.audit(VALID.replace("https://radio.station.org/stream", value))

    def test_secret_markers_are_rejected(self):
        with self.assertRaisesRegex(ConfigAuditError, "credential marker"):
            self.audit(VALID + "// RF983_OPERATOR_TOKEN must never be public\n")

    def test_poll_intervals_are_bounded(self):
        with self.assertRaisesRegex(ConfigAuditError, "statusPollMs"):
            self.audit(VALID.replace("statusPollMs: 15000", "statusPollMs: 1000"))
        with self.assertRaisesRegex(ConfigAuditError, "contentPollMs"):
            self.audit(VALID.replace("contentPollMs: 300000", "contentPollMs: 9999999"))


if __name__ == "__main__":
    unittest.main()
