"""Retrieve only the pinned public tables. Never follow paths supplied by the server."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ENDPOINT = "http://reactenzdb.lin-group.cn/api/reactenzdb/release-file"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads(Path(__file__).with_name("inputs.json").read_text(encoding="utf-8"))
    args.out.mkdir(exist_ok=True, parents=True)
    for item in manifest["files"]:
        name = item["name"]
        if Path(name).name != name or not name.endswith(".tsv.gz"):
            raise ValueError("Invalid local table name")
        path = args.out / name
        if path.exists():
            if hashlib.sha256(path.read_bytes()).hexdigest() != item["sha256"]:
                raise ValueError(f"Existing file differs: {name}")
            print("Verified existing", name)
            continue
        url = ENDPOINT + "?" + urlencode(dict(file="v2:" + item["path"], v=item["sha256"],
                                              snapshot=manifest["snapshot"]))
        with urlopen(url, timeout=120) as response:
            data = response.read(item["size"] + 1)
        if len(data) != item["size"] or hashlib.sha256(data).hexdigest() != item["sha256"]:
            raise ValueError(f"Download mismatch: {name}")
        with path.open("xb") as output:
            output.write(data)
        print("Verified download", name)


if __name__ == "__main__":
    main()
