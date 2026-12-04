"""Reference implementation tests driven by the browser grader's fixtures."""
import json
from pathlib import Path
import sys
import unittest

import numpy as np

PROJECT = Path(__file__).resolve().parents[1] / "projects/01-kinematics"
sys.path.insert(0, str(PROJECT))
from reference import analyze, determinant, forward, inverse

CASES = json.loads((PROJECT / "cases.json").read_text())


class Kinematics(unittest.TestCase):
    def test_forward_cases(self):
        for item in CASES["forward"]:
            with self.subTest(item=item["name"]):
                q1, q2 = np.deg2rad(item["angle"])
                np.testing.assert_allclose(forward(q1,q2,*item["length"]), item["point"], atol=1e-8, rtol=0)
                self.assertAlmostEqual(determinant(q2,*item["length"]),item["det"])

    def test_inverse_cases(self):
        for item in CASES["inverse"]:
            with self.subTest(item=item["name"]):
                target, lengths = item["point"], item["length"]
                report = analyze(*target,*lengths)
                self.assertEqual(report["state"],item["state"])
                self.assertEqual(len(report["solutions"]),item["count"])
                self.assertEqual(inverse(*target,*lengths),report["solutions"])
                if item["count"] == 2:
                    self.assertLess(report["solutions"][0][1] * report["solutions"][1][1],0)
                for solution, error in zip(report["solutions"], report["errors"]):
                    np.testing.assert_allclose(forward(*solution,*lengths), target, atol=1e-8, rtol=0)
                    self.assertLess(error,1e-8)


if __name__ == "__main__":
    unittest.main()
