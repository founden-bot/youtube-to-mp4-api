"""python -m unittest discover tests : a file is saved into a folder that was not there, and a folder that cannot be made is never paid for."""

import io
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parents[1]))
import youtube_to_mp4_api as tool  # noqa: E402

DONE = {"status": "done", "download_url": "https://example.com/file", "filename": "A talk v1.2.mp4"}


class Saves(unittest.TestCase):
    def test_makes_the_folder(self):
        with tempfile.TemporaryDirectory() as home, mock.patch.object(tool, "call", return_value=DONE), \
                mock.patch.object(tool.urllib.request, "urlopen", return_value=io.BytesIO(b"bytes")):
            path = tool.mp4("https://example.com/watch", folder=f"{home}/new/folder")
            self.assertEqual(path.read_bytes(), b"bytes")
            self.assertEqual([p.name for p in path.parent.iterdir()], [DONE["filename"]])

    def test_a_folder_that_cannot_be_made_costs_nothing(self):
        with tempfile.NamedTemporaryFile() as file, mock.patch.object(tool, "call") as paid:
            with self.assertRaises(OSError):
                tool.mp4("https://example.com/watch", folder=f"{file.name}/folder")
            paid.assert_not_called()


if __name__ == "__main__":
    unittest.main()
