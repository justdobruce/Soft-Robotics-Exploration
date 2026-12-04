"""Ensure Firebase staging keeps authorization isolated from the public Pages build."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from package_firebase import OWNER_PLACEHOLDER, prepare
from package_site import build


class FirebaseStaging(unittest.TestCase):
    def test_isolated_stages_and_public_pages(self):
        config = {
            "projectId": "demo-robotics-stage",
            "authDomain": "demo-robotics-stage.firebaseapp.com",
            "apiKey": "AIza" + "a" * 35,
            "appId": "1:1234567890:web:abcdef",
            "unrecognizedField": "staging-should-exclude-this",
        }

        with TemporaryDirectory() as directory:
            sandbox = Path(directory)
            enrollment = sandbox / "enrollment"
            authorized = sandbox / "authorized"
            pages = sandbox / "pages"
            build(pages)
            prepare(enrollment, config)
            assert_url = prepare(authorized, config, "testing-owner")
            self.assertEqual(assert_url, "https://demo-robotics-stage.firebaseapp.com")
            self.assertTrue((enrollment / "site/owner-setup.html").is_file())
            self.assertFalse((authorized / "site/owner-setup.html").exists())
            self.assertFalse((pages / "owner-setup.html").exists())

            rules = (authorized / "firebase/firestore.rules").read_text()
            self.assertIn("testing-owner", rules)
            self.assertNotIn(OWNER_PLACEHOLDER, rules)
            self.assertIn(OWNER_PLACEHOLDER, (enrollment / "firebase/firestore.rules").read_text())
            self.assertFalse((authorized / "site/firebase/firestore.rules").exists())
            self.assertFalse((pages / "firebase/firestore.rules").exists())
            public_config = (pages / "firebase/config.js").read_text()
            self.assertIn("enabled: false", public_config)
            self.assertNotIn("testing-owner", public_config)

            cloud_config = (authorized / "site/firebase/config.js").read_text()
            setup = json.loads(cloud_config.removeprefix("export const firebaseSetup = ").strip().removesuffix(";"))
            self.assertTrue(setup["enabled"])
            self.assertEqual(setup["allowedUid"], "testing-owner")
            self.assertNotIn("unrecognizedField", setup["options"])
            self.assertNotEqual((enrollment / "site/sw.js").read_bytes(), (authorized / "site/sw.js").read_bytes())

            with self.assertRaises(FileExistsError):
                prepare(authorized, config)
            with self.assertRaises(ValueError):
                prepare(sandbox / "foreign-domain", {**config, "authDomain": "example.firebaseapp.com"})
            with self.assertRaises(ValueError):
                prepare(sandbox / "bad-id", config, "owner/id")


if __name__ == "__main__":
    unittest.main()
