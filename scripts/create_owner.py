#!/usr/bin/env python3
"""Print the SQL that creates an owner account for the punch-card staff page.

The PIN hash must match server/crypto.js hmacHex(PIN_PEPPER, pin): HMAC-SHA256, lowercase hex.

Usage:
  PIN_PEPPER=<same value as the Cloudflare secret> python3 scripts/create_owner.py --name "איציק" --out owner.sql
  npx wrangler d1 execute cafe-hadibur-punch --remote --file owner.sql   # or --local for development
"""
import argparse
import hashlib
import hmac
import os
import secrets
import sys
import time
import uuid


def pin_hash(pepper: str, pin: str) -> str:
    return hmac.new(pepper.encode(), pin.encode(), hashlib.sha256).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--name", required=True)
    parser.add_argument("--pin", help="6 digits; random if omitted")
    parser.add_argument("--out", help="write the SQL to this file instead of stdout")
    args = parser.parse_args()

    pepper = os.environ.get("PIN_PEPPER")
    if not pepper:
        parser.error("PIN_PEPPER environment variable is required")
    pin = args.pin or f"{secrets.randbelow(10**6):06d}"
    if not (len(pin) == 6 and pin.isdigit()):
        parser.error("--pin must be exactly 6 digits")

    name = args.name.strip().replace("'", "''")
    sql = (
        "INSERT INTO staff (id, name, role, pin_hash, active, created_at) "
        f"VALUES ('{uuid.uuid4()}', '{name}', 'owner', '{pin_hash(pepper, pin)}', 1, {int(time.time() * 1000)});\n"
    )
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(sql)
    else:
        sys.stdout.write(sql)
    print(f"Owner PIN for {args.name}: {pin}  (shown once; store it safely)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
