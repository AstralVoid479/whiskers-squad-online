# Whiskers Squad Online v0.9 alpha — public hosting

Ta wersja jest przygotowana do uruchomienia na publicznym hostingu Node.js. Po wdrożeniu gracze mogą łączyć się z różnych sieci Wi-Fi i przez internet komórkowy — nie muszą być w tej samej sieci co host pokoju.

## Najprostsze wdrożenie: Render

1. Wypakuj ZIP na komputerze.
2. Umieść zawartość katalogu `whisker-squad-online` w repozytorium GitHub.
3. Zaloguj się do Render i wybierz **New → Blueprint**.
4. Połącz repozytorium. Render wykryje `render.yaml` i zaproponuje usługę `whiskers-squad-online`.
5. Utwórz usługę i poczekaj na wdrożenie.
6. Otwórz przydzielony adres HTTPS, np. `https://twoja-usluga.onrender.com`.

Każdy gracz otwiera ten sam adres, tworzy pokój lub wpisuje kod pokoju. Połączenia Socket.IO używają tego samego adresu co strona; przeglądarka automatycznie zestawia bezpieczne połączenie WebSocket przez HTTPS.

## Uruchomienie lokalne / Termux

```bash
npm install
npm start
```

Serwer domyślnie działa na porcie 3000. Hosting ustawia `PORT` automatycznie.

## Ważne ograniczenia wersji alpha

- Pokoje i czat są przechowywane w pamięci procesu. Po restarcie/usypianiu usługi pokoje znikną.
- Darmowy hosting może usypiać usługę przy braku ruchu; pierwsze wejście po przerwie może chwilę potrwać.
- To nadal alpha: synchronizacja rozgrywki jest oparta o hosta pokoju i wymaga testów z kilkoma urządzeniami.
- Nie ma kont graczy, trwałego zapisu ani pełnej ochrony przed nadużyciami. Udostępniaj adres znajomym, nie traktuj tego jeszcze jako gotowej publicznej gry na dużą skalę.
- Nie umieszczaj w czacie prywatnych danych (np. nazwiska, adresu, numeru telefonu).

## Kontrola działania

`/health` zwraca prosty status serwera. Render może używać tej ścieżki do sprawdzania, czy usługa działa.
