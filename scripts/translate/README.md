# Traducere nume/descrieri produse (import Ultra)

Ultra da des numele in engleza sau rusa. Dictionarele de aici au tradus
importul din 2026-09-23 (1.035 nume din engleza, 125 din rusa, 1.266 descrieri).

- `fold.py` — litere chirilice identice cu cele latine in coduri („ХМ 4625" -> „XM 4625").
- `tr.py` — `translate()` pentru descrieri (unitati, „х", „Да", fraze), `translate_name()` pentru nume rusesti.
- `en2ro.py` — `en2ro(nume, subcategorie)`: tipul produsului din engleza, prefix dupa subcategorie, culori de baza.

Folosire: exporta randurile cu `json_agg` (SELECT, nu COPY — COPY strica JSON-ul),
aplica functia, genereaza UPDATE-uri cu `$q$...$q$`, previzualizeaza, apoi ruleaza
intr-o tranzactie. Importul nu mai rescrie numele la update, deci traducerea ramane.
