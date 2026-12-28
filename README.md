# ClipForge

ClipForge je jednoduchý experimentální video editor, který běží přímo v prohlížeči.

## Funkce
- Import lokálního video souboru
- Náhled a přehrávání
- Výběr začátku a konce klipu
- Export vybraného úseku do WebM (pomocí MediaRecorder)

## Spuštění
Nejjednodušší je otevřít `index.html` v aktuálním prohlížeči. Pokud prohlížeč omezuje práci se soubory, spusť lokální server:

```bash
python -m http.server 8000
```

Potom otevři http://localhost:8000.

## Omezení
- Projekt je raný prototyp, ne profesionální editor.
- Export probíhá v reálném čase při přehrávání.
- Exportovaný soubor je WebM; podpora závisí na prohlížeči.
- Zatím není podporováno více stop, titulky, přechody ani pokročilé efekty.

## Stav projektu
První veřejný prototyp vytvořený jako základ pro další vývoj.
