import json, sys
for s in sys.argv[1:]:
    raw = open(f"w_{s}.json", "rb").read().decode("utf-8", errors="replace")
    d = json.loads(raw)
    print(f"===== {s}")
    for seg in d["transcription"]:
        print(f'{seg["offsets"]["from"]/1000:7.2f} {seg["offsets"]["to"]/1000:7.2f}  {seg["text"].strip()}')
