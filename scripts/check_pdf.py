#!/usr/bin/env python3
"""check_pdf.py — quick sanity report for a generated CSPA PDF.
Usage: python3 check_pdf.py <file.pdf>
Prints page count, size, and whether the PDF header looks valid.
"""
import sys, re

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 check_pdf.py <file.pdf>")
        sys.exit(1)
    path = sys.argv[1]
    data = open(path, "rb").read()
    if not data.startswith(b"%PDF"):
        print("WARN: not a PDF header:", data[:8])
    m = re.search(rb"/Type\s*/Pages.*?/Count\s+(\d+)", data, re.S)
    pages = m.group(1).decode() if m else "?"
    print(f"file : {path}")
    print(f"bytes: {len(data):,}")
    print(f"pages: {pages}")
    if pages != "?" and int(pages) < 2:
        print("WARN: suspiciously few pages")

if __name__ == "__main__":
    main()
