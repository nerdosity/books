# Studio · Scienze motorie

App di studio con lezioni, esercizi e tavole attribuite.

**Aggiornamento locale del 26 novembre 2026.** Integrate le nuove parti di Pedagogia: 14 capitoli, 212 quiz, 14 prove aperte e 12 tabelle. In ogni esame è disponibile **Autovalutazione · 30 domande**, con estrazione dall’intera banca a scelta multipla e opzioni mescolate. La copia contiene 269 lezioni, 2.481 quiz e 250 prove aperte. Lo sviluppo generale del primo anno resta in pausa; pendenze e ripresa in [SEGNALIBRO.txt](studio/SEGNALIBRO.txt).

**Apri il sito: https://nerdosity.github.io/books/**

## Sviluppo e pubblicazione

Serve Node.js 22; non occorre installare dipendenze.

```sh
npm --prefix studio run check
npm --prefix studio test
npm --prefix studio run build
```

Il file `studio/pronto/index.html` funziona anche offline con un doppio clic.
Ogni push su `main` compila e pubblica su GitHub Pages. I test si eseguono soltanto in locale.
Pages deve usare **GitHub Actions** come sorgente in Settings → Pages.

## Dati personali

Il repository è pubblico. Non aggiungere credenziali, backup, appunti o profili del browser.
Le cartelle `.local`, i file di ambiente, i backup e la copia compilata sono esclusi dal versionamento.
Il workflow controlla i file e prepara una cartella di pubblicazione contenente soltanto l'HTML compilato.

Progressi, appunti e impostazioni rimangono nel browser. La compilazione non li legge.
Il token ElevenLabs facoltativo viene inserito da ciascun utente sul proprio dispositivo;
non è incluso nel sito o nei backup dei progressi. La generazione audio invia il brano e il token all'API ElevenLabs su richiesta.

Passando dal file locale al sito, esporta e importa il backup dalle preferenze: sono spazi di salvataggio distinti.
Conserva il backup sul dispositivo, fuori dal repository.

Le lezioni sono materiale didattico in sviluppo, non una certificazione della copertura del programma.
Le attribuzioni delle tavole e le fonti sono disponibili nell'app e nei dati del progetto.
