"""Rebuild the Elgato ZIP without modifying its streamed entries in place."""
from hashlib import sha256
from pathlib import Path
from sys import argv
from zipfile import ZipFile

source, extracted, output = map(Path, argv[1:])
modules = {
    f"ninja.socialstream.streamdeck.sdPlugin/node_modules/@node-datachannel/win32-{arch}-msvc/node_datachannel.node"
    for arch in ("x64", "arm64")
}
expected = {}
with ZipFile(source) as original, ZipFile(output, "x") as signed:
    names = original.namelist()
    if len(set(names)) != len(names) or not modules.issubset(names):
        raise ValueError("Missing Windows modules or duplicate plugin entries")
    for entry in original.infolist():
        name = entry.filename
        content = (extracted / name).read_bytes() if name in modules else original.read(entry)
        expected[name] = sha256(content).digest()
        signed.writestr(entry, content)

with ZipFile(output) as result:
    if result.namelist() != names:
        raise ValueError("Plugin file list changed")
    for name, digest in expected.items():
        if sha256(result.read(name)).digest() != digest:
            raise ValueError(f"Plugin content differs for {name}")
print(f"Verified {len(expected)} packaged entries including both Windows modules")
