import unittest

from starmesh_sdk import decode_payload
from starmesh_sdk.errors import NotImplementedStarMeshError


class PythonSdkPlaceholderTest(unittest.TestCase):
    def test_python_sdk_is_staged_only(self):
        with self.assertRaises(NotImplementedStarMeshError):
            decode_payload("example.sm")


if __name__ == "__main__":
    unittest.main()
