import re, sys
sys.stdout.reconfigure(encoding="utf-8")
path = sys.argv[1]; first_db = float(sys.argv[2]); barsec = float(sys.argv[3])  # 4/4 bar seconds
L = open(path, encoding="utf-8").read().split("\n")
# M:2/4 L:1/16 => 8 units per bar, half 4/4 bar
unit_per_bar = 8 if "M:2/4" in L[2] else 16
sec_per_bar = barsec / 2 if "M:2/4" in L[2] else barsec
t = 0.0; sec = ""
for i, l in enumerate(L):
    if l.startswith("% "): sec = l[2:]
    if l.strip() == "V: Vocal":
        body = L[i + 1]
        nb = body.count("|")
        print(f"L{i+2:3d} {sec:8s} t={t:6.2f}  bars={nb}  {body}")
        t += nb * sec_per_bar
