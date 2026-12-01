"""Reject renamed copies before the asset factory can register them as completed."""
import hashlib
import json
import os
import struct


def geometry_fingerprint(file):
    with open(file, "rb") as handle:
        data = handle.read()
    if len(data) < 20 or struct.unpack_from("<III", data) != (0x46546c67, 2, len(data)):
        raise ValueError("Invalid GLB header")
    offset = 12
    metadata = None
    binary = None
    while offset < len(data):
        if offset + 8 > len(data):
            raise ValueError("Truncated GLB chunk")
        size, kind = struct.unpack_from("<II", data, offset)
        offset += 8
        if size % 4 or offset + size > len(data):
            raise ValueError("Invalid GLB chunk size")
        chunk = data[offset:offset + size]
        if kind == 0x4e4f534a:
            metadata = json.loads(chunk.decode("utf8"))
        elif kind == 0x004e4942:
            binary = chunk
        offset += size
    if not metadata or binary is None or not metadata.get("meshes"):
        raise ValueError("GLB is missing mesh data")
    # Strip naming and material assignments, preserving transforms and topology.
    geometry = {
        "nodes": [{k: v for k, v in n.items() if k not in ("name", "extras")} for n in metadata.get("nodes", [])],
        "meshes": [[{k: v for k, v in p.items() if k not in ("material", "extras")} for p in m.get("primitives", [])] for m in metadata["meshes"]],
        "accessors": metadata.get("accessors", []),
        "bufferViews": metadata.get("bufferViews", []),
    }
    digest = hashlib.sha256(json.dumps(geometry, sort_keys=True, separators=(",", ":")).encode("utf8"))
    digest.update(binary)
    return digest.hexdigest()


class GeometryGate:
    def __init__(self, root):
        self.files = {}
        for directory, _, names in os.walk(root):
            for name in names:
                if not name.lower().endswith(".glb") or name.endswith(".pending.glb"):
                    continue
                path = os.path.realpath(os.path.join(directory, name))
                try:
                    self.files.setdefault(geometry_fingerprint(path), set()).add(path)
                except (ValueError, OSError, struct.error):
                    # Existing corrupt files are tracked by the repository audit.
                    continue

    def verify(self, candidate, destination):
        fingerprint = geometry_fingerprint(candidate)
        target = os.path.realpath(destination)
        matches = self.files.get(fingerprint, set()) - {target}
        if matches:
            raise ValueError("Duplicate geometry, not a distinct asset: " + os.path.relpath(sorted(matches)[0]))
        return fingerprint

    def register(self, fingerprint, destination):
        target = os.path.realpath(destination)
        for paths in self.files.values():
            paths.discard(target)
        self.files.setdefault(fingerprint, set()).add(target)
