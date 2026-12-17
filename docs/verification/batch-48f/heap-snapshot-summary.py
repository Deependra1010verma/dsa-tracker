"""Summarize synthetic heap snapshots without publishing their strings or payloads."""
from array import array
from collections import Counter, deque
from pathlib import Path
import json
import re
import sys

FIELDS = {"stage", "isDue", "isScheduled", "isOverdue", "daysAway"}


def summarize(path):
    data = json.loads(Path(path).read_text())
    metadata = data["snapshot"]["meta"]
    nodes, edges, strings = (data[k] for k in ("nodes", "edges", "strings"))
    node_width = len(metadata["node_fields"])
    edge_width = len(metadata["edge_fields"])
    node_types = metadata["node_types"][0]
    edge_types = metadata["edge_types"][0]
    field = {k: metadata["node_fields"].index(k) for k in ("type", "name", "self_size", "edge_count")}
    offsets = array("I", [0])
    count = len(nodes) // node_width
    for node in range(count):
        offsets.append(offsets[-1] + nodes[node * node_width + field["edge_count"]] * edge_width)

    parents = [None] * count
    shaped = []
    sizes = Counter()
    for owner in range(count):
        start = owner * node_width
        sizes[node_types[nodes[start + field["type"]]]] += nodes[start + field["self_size"]]
        properties = set()
        for edge in range(offsets[owner], offsets[owner + 1], edge_width):
            kind = edge_types[edges[edge]]
            if kind in ("weak", "shortcut"):
                continue
            key_value = edges[edge + 1]
            key = str(key_value) if kind in ("element", "hidden") else strings[key_value]
            if kind == "property":
                properties.add(key)
            target = edges[edge + 2] // node_width
            if parents[target] is None:
                parents[target] = []
            parents[target].append((owner, kind, key))
        if FIELDS <= properties:
            shaped.append(owner)

    def retainers(node):
        queue = deque([(node, [])])
        seen = {node}
        while queue:
            current, chain = queue.popleft()
            if not current:
                return chain
            for prior, kind, key in parents[current] or ():
                if prior in seen:
                    continue
                seen.add(prior)
                start = prior * node_width
                category = node_types[nodes[start + field["type"]]]
                name = strings[nodes[start + field["name"]]]
                # Preserve only the symbols used in the retention diagnosis.
                identity = re.sub(r" @[0-9]+", "", name) if name.startswith("system / Context") else ""
                symbol = key if kind == "context" and re.fullmatch(r"[a-zA-Z_$][a-zA-Z0-9_$]{0,15}", key) else ""
                queue.append((prior, chain + [[category, identity, kind, symbol]]))
        return []

    step = max(1, len(shaped) // 6)
    examples = [retainers(node) for node in shaped[::step][:6]]
    return {
        "snapshot": Path(path).name.rsplit(".", 2)[-2],
        "heapNodeCount": count,
        "selfBytesByKind": sizes,
        "revisionStateShapeCount": len(shaped),
        "retainerPathLengths": [len(chain) for chain in examples],
        "retainerContextVariables": [[step[3] for step in chain if step[3]] for chain in examples],
    }


if __name__ == "__main__":
    print(json.dumps([summarize(path) for path in sys.argv[1:]], indent=2))
