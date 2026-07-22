from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
NOTICE = ROOT / "THIRD_PARTY_NOTICES.md"
ASSET_DIRS = (ROOT / "frontend/public/art", ROOT / "frontend/public/audio")


def main() -> int:
    notice = NOTICE.read_text(encoding="utf-8")
    assets = sorted(
        path.relative_to(ROOT).as_posix()
        for directory in ASSET_DIRS
        for path in directory.iterdir()
        if path.is_file()
    )
    missing = [path for path in assets if f"`{path}`" not in notice]
    if missing:
        for path in missing:
            print(f"Missing third-party notice: {path}")
        return 1
    print(f"Third-party notices cover {len(assets)} redistributed assets.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
