#!/usr/bin/env python3
"""CareerOS guided Python exercise. Use only local, synthetic input.

Run: python3 receipt_import.py --self-test
     python3 receipt_import.py sample.csv --report report.json
     python3 receipt_import.py service.json

CSV columns: tenant,reference,amount_cents
JSON: an array of objects with those fields. Amounts are integral cents.
Try adding line-level CSV reporting, then a log reconciliation command.
"""
import argparse
import csv
import io
import json
import re
from pathlib import Path
import unittest

CENTS = re.compile(r"[0-9]{1,9}\Z")
FIELDS = ("tenant", "reference", "amount_cents")
DEMO = """tenant,reference,amount_cents
A, 007,125
A,007,125
B,007,225
A,007,175
,009,0
A,010,broken
"""


def read_rows(source, kind):
    if kind == "csv":
        reader = csv.DictReader(source)
        if reader.fieldnames != list(FIELDS):
            raise ValueError("expected CSV fields in order: " + ", ".join(FIELDS))
        return reader
    data = json.load(source)
    if not isinstance(data, list):
        raise ValueError("expected an array")
    return data


def parse_row(row):
    if not isinstance(row, dict) or set(row) != set(FIELDS):
        return None, "invalid shape"
    tenant, reference, raw_cents = (row[field] for field in FIELDS)
    if not isinstance(tenant, str) or not isinstance(reference, str):
        return None, "invalid identity type"
    key = (tenant.strip(), reference.strip())
    if not all(key):
        return None, "missing identity"
    # bool is a subclass of int in Python. True is not an amount.
    if type(raw_cents) is int:
        amount = raw_cents
    elif isinstance(raw_cents, str) and CENTS.fullmatch(raw_cents.strip()):
        amount = int(raw_cents.strip())
    else:
        return None, "invalid amount"
    if not 0 <= amount <= 999_999_999:
        return None, "invalid amount"
    return (key, amount), None


def summarize(rows):
    ledger = {}
    totals = {}
    duplicates = 0
    rejected = []
    seen = 0
    for index, row in enumerate(rows, 1):
        seen += 1
        item, error = parse_row(row)
        if error:
            rejected.append({"record": index, "reason": error})
            continue
        key, cents = item
        if key in ledger:
            if ledger[key] == cents:
                duplicates += 1
            else:
                rejected.append({"record": index, "reason": "payload conflict"})
            continue
        ledger[key] = cents
        tenant, _ = key
        totals[tenant] = totals.get(tenant, 0) + cents
    return {
        "records": seen,
        "accepted": len(ledger),
        "duplicates": duplicates,
        "rejected": rejected,
        "totals_cents": dict(sorted(totals.items())),
    }


class ReceiptTests(unittest.TestCase):
    def test_fixture(self):
        report = summarize(read_rows(io.StringIO(DEMO), "csv"))
        self.assertEqual(report["totals_cents"], {"A": 125, "B": 225})
        self.assertEqual(report["records"], 6)
        self.assertEqual(report["duplicates"], 1)
        self.assertEqual([row["record"] for row in report["rejected"]], [4, 5, 6])
        self.assertEqual(report["accepted"] + report["duplicates"] + len(report["rejected"]), 6)

    def test_zero_and_leading_zeros(self):
        rows = read_rows(io.StringIO(
            '[{"tenant":"A","reference":"007","amount_cents":0},'
            '{"tenant":"A","reference":"7","amount_cents":12}]'
        ), "json")
        report = summarize(rows)
        self.assertEqual(report["accepted"], 2)
        self.assertEqual(report["totals_cents"], {"A": 12})

    def test_bool_and_bad_file(self):
        self.assertEqual(parse_row({"tenant": "A", "reference": "7", "amount_cents": True})[1],
                         "invalid amount")
        with self.assertRaises(ValueError):
            read_rows(io.StringIO('{"amount_cents":1}'), "json")
        with self.assertRaises(ValueError):
            read_rows(io.StringIO("wrong,header\n1,2\n"), "csv")

    def test_conflict_does_not_replace(self):
        rows = [dict(tenant="A", reference="7", amount_cents=n) for n in (8, 9, 8)]
        report = summarize(rows)
        self.assertEqual(report["totals_cents"], {"A": 8})
        self.assertEqual(report["duplicates"], 1)
        self.assertEqual(report["rejected"], [{"record": 2, "reason": "payload conflict"}])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", nargs="?", type=Path)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        result = unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(ReceiptTests))
        return 0 if result.wasSuccessful() else 1
    try:
        if args.file is None:
            report = summarize(read_rows(io.StringIO(DEMO), "csv"))
        else:
            kind = args.file.suffix.lower().removeprefix(".")
            if kind not in {"csv", "json"}:
                raise ValueError("choose a .csv or .json file")
            with args.file.open(encoding="utf-8-sig", newline="") as source:
                report = summarize(read_rows(source, kind))
        output = json.dumps(report, indent=2) + "\n"
        if args.report:
            # Avoid truncating an existing file, including the input.
            with args.report.open("x", encoding="utf-8") as target:
                target.write(output)
        else:
            print(output, end="")
    except (OSError, ValueError, csv.Error) as error:
        parser.exit(2, str(error) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
