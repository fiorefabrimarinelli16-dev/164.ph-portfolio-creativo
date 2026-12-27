# Portfolio di Fiorenzo Marinelli

Sito a pagina unica: fotografia, video e progetti grafici, dal metodo di lavoro ai risultati.
Laboratorio di web design & multimedia, Università di San Marino.

## Struttura

    index.html
    css/
      bootstrap-grid.css     griglia Bootstrap 5.3.3
      main.css               impaginazione delle sezioni
      style.css              colori, caratteri, testo di base (minimo 16 pt)
    js/
      main.js                animazioni GSAP, menu, gallerie, video
    assets/
      dati/foto.js           elenco delle foto delle gallerie e delle coppie prima/dopo
      dati/video.js          elenco e testi dei video
      gsap/                  GSAP 3.13 (ScrollTrigger, ScrollSmoother, SplitText)
      video/                 file video
    img/
      atletica/ vienna/ imola/ caroselli/ luce/ prima-dopo/ ritratto/ logo/ video/

Ogni `<img>` in index.html deve avere `width` e `height`: senza, la pagina cambia
lunghezza mentre si carica e i capitoli fissi finiscono fuori posto.

Le foto larghe più di 1200 px hanno una copia `-1200.jpg` (`-800.jpg` nelle colonne `col-lg-4`):
è quella indicata in `src`,
mentre `srcset` lascia la versione grande agli schermi che ne hanno bisogno.

## Vederlo in locale

    python3 -m http.server 8000

Poi aprire http://localhost:8000

## Aggiungere un video

1. Esportare il file in `assets/video/` (1600 px, sotto i 25 MB) e un fotogramma in `img/video/`.
2. Copiare un blocco in `assets/dati/video.js` e cambiare titolo, testo e percorsi.

Con due o più video il sito mostra da solo i pulsanti per sceglierli.
