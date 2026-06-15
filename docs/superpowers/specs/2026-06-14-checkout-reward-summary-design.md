# Checkout Reward Summary Design

## Goal

Premiile selectate trebuie să actualizeze imediat sumarul checkout-ului. Un produs-premiu adăugat din cont trebuie să deschidă direct checkout-ul, cu premiul selectat și produsul afișat ca gratuit.

## Flow

- Butonul „Adaugă în coș” adaugă varianta produsului și navighează la `/cart?reward=<cod>`.
- Butonul „Finalizează Comanda” păstrează codul și navighează la `/checkout?reward=<cod>`.
- Coșul persistă un singur cod de premiu selectat și îl reutilizează la reveniri ulterioare.
- Un cod nou selectat înlocuiește codul anterior.
- Coșul elimină automat codul persistent dacă premiul a expirat, a fost folosit sau produsul-premiu nu mai este în coș.
- Pagina checkout acceptă parametrul `reward`, dar îl folosește doar dacă acel cod există în lista premiilor active returnate de server.
- Selectorul premiului și sumarul folosesc aceeași stare client-side.
- Sumarul afișează subtotalul brut, premiul ca reducere negativă și totalul final.
- Pentru un produs-premiu selectat, linia produsului afișează prețul original tăiat și eticheta „Gratuit”.
- Coșul afișează codul premiului, reducerea, totalul final și marchează produsul-premiu drept „Gratuit”.
- Tranzacția checkout recalculează și validează premiul; estimarea din UI nu este autoritativă.

## Error Handling

- Un cod URL invalid sau expirat nu este preselectat.
- Dacă adăugarea produsului eșuează, utilizatorul rămâne în cont și vede mesajul existent.
- Dacă premiul nu mai este valid la submit, serverul respinge checkout-ul cu mesajul existent.

## Testing

- Teste unitare pentru sumarul estimat și URL-ul de checkout.
- TypeScript, lint țintit și build de producție.
