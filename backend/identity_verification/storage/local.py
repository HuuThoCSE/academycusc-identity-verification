import os

from pathlib import Path
from tempfile import NamedTemporaryFile

from .base import EvidenceStorage


class LocalStorageBackend(EvidenceStorage):

    def __init__(self, root):
        self.root = Path(root).resolve()

    def _resolve(self, key):
        target = (self.root / key).resolve()

        if (
            target == self.root
            or not target.is_relative_to(self.root)
        ):
            raise ValueError("Invalid evidence key")

        return target

    def save(self, key, content):
        target = self._resolve(key)

        target.parent.mkdir(
            parents=True,
            exist_ok=True,
            mode=0o700,
        )

        temporary = None

        try:
            with NamedTemporaryFile(
                dir=target.parent,
                delete=False,
            ) as stream:

                temporary = Path(stream.name)

                stream.write(content)
                stream.flush()

                os.fsync(stream.fileno())

            os.chmod(temporary, 0o600)

            # Atomic creation without overwrite.
            os.link(temporary, target)

        finally:
            if temporary is not None:
                temporary.unlink(missing_ok=True)

    def read(self, key):
        return self._resolve(key).read_bytes()

    def exists(self, key):
        return self._resolve(key).is_file()

    def delete(self, key):
        self._resolve(key).unlink(missing_ok=True)
