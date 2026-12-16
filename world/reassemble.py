"""Reassemble the byte-exact Metropolis world archive from Git-tracked parts."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
import io

root = Path(__file__).resolve().parent
name = "Metropolis-World-Recovery-3.0.zip"
data = b"".join((root / "archive-parts" / f"{name}.part{i:02d}").read_bytes() for i in range(1, 10))
expected = "2ff98ea051ff8c26de7d63738e09b04ec10e658a933061d468705a62cf14c2af"
if len(data) != 4029324 or sha256(data).hexdigest() != expected:
    raise SystemExit("Archive integrity verification failed")
with ZipFile(io.BytesIO(data)) as z:
    bad = z.testzip()
    if bad is not None:
        raise SystemExit(f"Corrupt ZIP member: {bad}")
(root / name).write_bytes(data)
print(f"Verified {name}: {len(data)} bytes, SHA-256 {expected}")
