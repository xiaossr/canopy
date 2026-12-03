"""Generate display-size WebP copies; original artwork is never changed.

Run: python3 internal/generate_art_previews.py
Requires Pillow. The generated manifest and previews are checked into the site.
"""
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
output = ROOT / "public/art-previews"
output.mkdir(parents=True, exist_ok=True)
manifest = {}
for source in sorted((ROOT / "public/art").iterdir()):
    if source.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
        continue
    name = source.stem + ".webp"
    with Image.open(source) as image:
        image = ImageOps.exif_transpose(image).convert("RGB")
        image.thumbnail((760, 1000))
        destination = output / name
        if not destination.exists() or destination.stat().st_mtime < source.stat().st_mtime:
            image.save(destination, format="WEBP", quality=85, method=5)
        manifest[source.name] = {"src": "/art-previews/" + name, "width": image.width, "height": image.height}
manifest_path = ROOT / "src/generated/art-previews.json"
manifest_path.parent.mkdir(parents=True, exist_ok=True)
manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
print(f"Prepared {len(manifest)} artwork previews.")
