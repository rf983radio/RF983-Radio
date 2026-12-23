# RF983 public website configuration audit

Run this local, fail-closed check before deploying a real `config.js`:

```powershell
python ops/website_config_audit.py --config .\config.js
```

The command validates that the stream and API URLs are non-placeholder public HTTPS endpoints, use the same hostname and canonical routes (`/stream` and `/`), contain no credentials/query/fragment/custom port, and have bounded polling intervals. It rejects credential markers and does not print endpoint values.

The repository's checked-in `config.js` intentionally has blank stream and API values. The audit must fail on that template until an operator supplies the actual, independently approved deployment configuration. Do not commit private production config or credentials to Git.

## Validation

```powershell
python -m unittest discover -s tests -p "test_website_config_audit.py"
```

## Strict limitations

This tool reads a local file only. It does not perform DNS, TLS, HTTP reachability, API schema, public feed, audio decoding, stream-soak, or browser checks. Those must be run against the real deployed host using the Broadcast-Engine launch acceptance procedure. A pass is not launch approval.
