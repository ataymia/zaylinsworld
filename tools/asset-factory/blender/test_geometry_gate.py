"""Standalone regression tests, no Blender dependency."""
import json
import os
import struct
import tempfile
import unittest
from geometry_gate import GeometryGate, geometry_fingerprint


def fixture(path, name, data=b"ABCD", x=0, material=0):
    j = {"asset":{"version":"2.0"}, "nodes":[{"name":name,"mesh":0,"translation":[x,0,0]}],
         "meshes":[{"name":name,"primitives":[{"attributes":{"POSITION":0},"material":material}]}],
         "accessors":[{"bufferView":0,"count":1,"type":"SCALAR","componentType":5126}],
         "bufferViews":[{"buffer":0,"byteLength":4}]}
    raw = json.dumps(j).encode("utf8")
    raw += b" " * (-len(raw) % 4)
    binary = data + b"\0" * (-len(data) % 4)
    with open(path,"wb") as f:
        f.write(struct.pack("<IIIII",0x46546c67,2,28+len(raw)+len(binary),len(raw),0x4e4f534a))
        f.write(raw)
        f.write(struct.pack("<II",len(binary),0x004e4942))
        f.write(binary)


class GateTest(unittest.TestCase):
    def test_renaming_and_material_changes_do_not_pass(self):
        with tempfile.TemporaryDirectory() as d:
            a=os.path.join(d,"original.glb")
            b=os.path.join(d,"candidate.pending.glb")
            fixture(a,"boat")
            fixture(b,"ring",material=9)
            gate=GeometryGate(d)
            self.assertEqual(geometry_fingerprint(a),geometry_fingerprint(b))
            with self.assertRaisesRegex(ValueError,"Duplicate geometry"):
                gate.verify(b,os.path.join(d,"new.glb"))
            self.assertEqual(gate.verify(b,a),geometry_fingerprint(a))
            fixture(b,"new",data=b"EFGH")
            fp=gate.verify(b,os.path.join(d,"new.glb"))
            gate.register(fp,os.path.join(d,"new.glb"))
            with self.assertRaises(ValueError):
                gate.verify(b,os.path.join(d,"third.glb"))
            fixture(b,"different",x=2)
            self.assertNotEqual(gate.verify(b,os.path.join(d,"third.glb")),fp)

    def test_malformed_file_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            f=os.path.join(d,"bad.glb")
            with open(f,"wb") as h:
                h.write(b"not a model")
            with self.assertRaises(ValueError):
                geometry_fingerprint(f)


if __name__ == "__main__":
    unittest.main()
