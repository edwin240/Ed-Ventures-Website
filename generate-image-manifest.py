from pathlib import Path
import json
import re

try:
    from PIL import Image, ImageOps
except ImportError as error:
    raise SystemExit(
        "Thumbnail generation requires Pillow. Install it with: python -m pip install Pillow"
    ) from error

CATEGORY_FOLDERS = [
    Path("images/Furniture"),
    Path("images/Photography"),
    Path("images/Other Work"),
]
SHARE_IMAGE_SIZE = (1200, 630)

PRODUCT_FOLDERS = sorted(
    product_folder
    for category_folder in CATEGORY_FOLDERS
    if category_folder.exists()
    for product_folder in category_folder.iterdir()
    if product_folder.is_dir()
)


def image_key(stem):
    match = re.match(r"^(.*)-(\d+)([a-z]?)$", stem, re.IGNORECASE)
    if match:
        return match.group(1), int(match.group(2)), match.group(3).lower()
    return stem, 0, ""


def is_thumbnail(file):
    return re.search(r"_Thumbs?-\d+[a-z]?$", file.stem, re.IGNORECASE) is not None


def is_share_image(file):
    return file.stem.lower().endswith("-share")


def thumbnail_key(file):
    match = re.search(r"_Thumbs?-(\d+)([a-z]?)$", file.stem, re.IGNORECASE)
    if not match:
        return None
    stem = f"{file.stem[:match.start()]}-{match.group(1)}{match.group(2)}"
    return image_key(stem)


def thumbnail_path(file):
    prefix, number, suffix = image_key(file.stem)
    return file.with_name(f"{prefix}_Thumb-{number}{suffix}.avif")


def generate_share_image(file):
    prefix, _, _ = image_key(file.stem)
    share_path = file.with_name(f"{prefix}-share.jpg")
    with Image.open(file) as image:
        image = ImageOps.exif_transpose(image)
        image = ImageOps.fit(
            image,
            SHARE_IMAGE_SIZE,
            method=Image.Resampling.LANCZOS,
        )
        image.convert("RGB").save(share_path, "JPEG", quality=85, optimize=True)
    return share_path


def image_sort_key(file):
    _, number, suffix = image_key(file.stem)
    return number, suffix, file.name.casefold()


for folder in PRODUCT_FOLDERS:
    manifest_path = folder / "images.json"
    image_files = [
        file for file in folder.iterdir()
        if file.is_file()
        and file.suffix.lower() in {".avif", ".webp", ".jpg", ".jpeg", ".png"}
    ]

    share_files = sorted(
        (file for file in image_files if is_share_image(file)),
        key=lambda file: file.name.casefold(),
    )
    full_files = [
        file for file in image_files
        if not is_thumbnail(file) and not is_share_image(file)
    ]
    ordered_files = sorted(full_files, key=image_sort_key)
    if not share_files and ordered_files:
        share_file = generate_share_image(ordered_files[0])
        share_files.append(share_file)
        print(f"Generated share image {share_file} from {ordered_files[0]}")

    full_image_keys = {image_key(file.stem) for file in ordered_files}
    thumbnail_files = {}
    for file in image_files:
        if is_thumbnail(file):
            key = thumbnail_key(file)
            if key is None or key not in full_image_keys:
                file.unlink()
                print(f"Removed orphan thumbnail {file}")
                continue
            thumbnail_files.setdefault(key, []).append(file)

    thumbnails = []
    for file in ordered_files:
        key = image_key(file.stem)
        expected_thumbnail = thumbnail_path(file)
        matching_thumbnails = thumbnail_files.get(key, [])
        thumbnail = next(
            (
                candidate
                for candidate in matching_thumbnails
                if candidate.name == expected_thumbnail.name
            ),
            matching_thumbnails[0] if matching_thumbnails else None,
        )
        if thumbnail is None:
            with Image.open(file) as image:
                image.thumbnail((640, 640), Image.Resampling.LANCZOS)
                image.convert("RGB").save(
                    expected_thumbnail, "AVIF", quality=78, speed=6
                )
            thumbnail = expected_thumbnail
            print(f"Generated thumbnail {thumbnail}")
        thumbnails.append(thumbnail.name)

    manifest = {
        "full": [file.name for file in ordered_files],
        "thumbs": thumbnails,
        "share": [file.name for file in share_files],
    }
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(
        f"Generated {manifest_path} "
        f"({len(ordered_files)} full, {len(thumbnails)} thumbnails, "
        f"{len(share_files)} share images)"
    )
