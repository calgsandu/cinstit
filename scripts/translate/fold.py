import re, sys, json
H = dict(zip("АВЕКМНОРСТХаеорсх", "ABEKMHOPCTXaeopcx"))
CYR = re.compile(r"[Ѐ-ӿ]")
def fold(text):
    def tok(m):
        t = m.group(0)
        if not CYR.search(t): return t
        if any(CYR.match(c) and c not in H for c in t): return t
        # doar coduri/cuvinte latine cu o litera strecurata, sau coduri scrise cu majuscule
        if re.search(r"[A-Za-z0-9]", t) or t.isupper(): return "".join(H.get(c, c) for c in t)
        return t
    return re.sub(r"[\wЀ-ӿ]+", tok, text)
if __name__ == "__main__":
    for s in ["Uscător de păr Polaris PHD2600AСi","USB-С","Tip Baterie: ААА","9А•h","Frigider Atlant ХМ 4625","Mașină Atlant СМА 70У1214-11","Сeramic Apricot","Кастрюля с крышкой","сок"]:
        print(s, "->", fold(s), bool(CYR.search(fold(s))))
