#!/usr/bin/env python3
"""Import the supplied 96 kbps ZIP into a local MkDocs checkout."""
import argparse
import json
import pathlib
import re
import zipfile

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=pathlib.Path)
    parser.add_argument("--repo", type=pathlib.Path,
                        default=pathlib.Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    root = args.repo.resolve()
    if not (root / "mkdocs.yml").is_file():
        parser.error("Not a MkDocs repository")
    target = root / "docs" / "assets" / "audio"
    expected = {f"{n:03d}.mp3" for n in range(1, 154)}
    with zipfile.ZipFile(args.zip) as archive:
        members = {}
        for info in archive.infolist():
            if info.is_dir():
                continue
            name = pathlib.PurePosixPath(info.filename.replace(chr(92), "/")).name
            if not re.fullmatch(r"[0-9]{3}\.mp3", name) or name not in expected:
                parser.error(f"Unexpected entry: {info.filename}")
            if name in members or not 0 < info.file_size < 10 * 1024 * 1024:
                parser.error(f"Duplicate or invalid size: {name}")
            members[name] = info
        if set(members) != expected:
            parser.error(f"Missing files: {sorted(expected - set(members))}")
        bad = archive.testzip()
        if bad:
            parser.error(f"CRC error: {bad}")
        # Validate all signatures before writing anything.
        for name, info in members.items():
            with archive.open(info) as stream:
                magic = stream.read(3)
            if magic[:3] != b"ID3" and not (len(magic) >= 2 and magic[0] == 255 and magic[1] & 224 == 224):
                parser.error(f"Invalid MP3 header: {name}")
        target.mkdir(parents=True, exist_ok=True)
        for name in sorted(members):
            (target / name).write_bytes(archive.read(members[name]))
        manifest = {"version": 1, "tracks": [f"{n:03d}" for n in range(1, 154)]}
        (target / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    total = sum((target / n).stat().st_size for n in expected)
    print(f"Imported {len(expected)} MP3 files ({total / 1048576:.2f} MiB)")
    print("Review and commit docs/assets/audio/ to your audio branch.")

if __name__ == "__main__":
    main()
