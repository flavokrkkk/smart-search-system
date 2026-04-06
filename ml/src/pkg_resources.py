from __future__ import annotations

from importlib.metadata import EntryPoint, entry_points
from typing import Iterator


class WorkingSet:
    def iter_entry_points(self, group: str, name: str | None = None) -> Iterator[EntryPoint]:
        for entry_point in entry_points(group=group):
            if name is None or entry_point.name == name:
                yield entry_point
