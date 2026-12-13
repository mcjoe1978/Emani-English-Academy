# EMANI English Academy · 12 decembrie 2026

Ema trebuie să poată lucra singură și să înțeleagă feedbackul. După fiecare schimbare actualizăm aici rezolvările, verificările, problemele deschise și pasul următor.

## Starea raportată la preluare

- KOALA are 35 de întrebări din 3.644, fără repetare în următoarele 30 de simulări ale elevului. Progresul rămâne vizibil cu numărul de întrebări fără răspuns. „Înapoi la teste” apare și sus la verificare.
- Vocabular A1 combină 999 de fișe Starters și Movers, cu căutare și runde de 10. Selectorul așteaptă materialele A2.
- Movers Listening deblochează răspunsurile după ascultarea fișierului audio. Speaking verifică transcrierea. Exersarea după model rămâne fără calificativ.

## Speaking · speech2

Rezolvat în cod — „Te ascult” apare la confirmarea pornirii. Dacă serviciul nu răspunde, se revine la reîncercare sau la model după 20 s la pornire, 15 s la ascultare sau 5 s după oprire. Transcrierea rămâne disponibilă pentru verificare.

Teste locale cu recunoaștere simulată — ambele coșuri, pornire blocată, oprire blocată, permisiune refuzată, încheiere fără text, răspuns corect și continuare după model. Verificat și cazul fără suport de recunoaștere.

Deschis — verificarea pe Safari cu microfon real. Următorul pas este parcurgerea ambelor coșuri pe iPhone, întâi cu acces permis, apoi cu acces refuzat și continuare după model.

## Speaking · keywords1

Rezolvat — la „What fruit…?” acceptăm numele fructului și răspunsuri scurte precum „First basket, two apples”. Dacă apar coșul și cantitatea, verificăm și aceste detalii. Oferim propoziția completă ca model. Formulările neclare pot fi reluate.

Verificat local — 36 de cazuri pentru ambele coșuri și simulările de microfon. Deschis — transcrierea reală pe Safari. Urmează proba cu „First basket, two apples” și „Second basket, two pears” pe iPhone, inclusiv compararea textului afișat cu ce s-a spus.

## KOALA · resume1

În pagina elevului apare doar ultima încercare dacă este încă deschisă. Generarea confirmată elimină imediat cardul precedent. După finalizare nu reapar simulări vechi. Rezultatele și istoricul părintelui rămân disponibile.

Verificat local cu date simulate — listă goală, două simulări începute, ultima finalizată, test lipsă, fără dată de început, istoric părinte. Urmează verificarea în cont pe iPhone, inclusiv revenirea după finalizare. Rămâne deschisă proba Speaking în Safari.

## Meniul elevului · grid1

Patru butoane egale în două rânduri. Sus sunt simulările KOALA și Cambridge, jos Vocabular A1 și Învață gramatică. Cambridge deschide antrenamentul existent, fără „A1 Movers” în meniu.

Verificat în Chromium la 320, 375, 393, 430 și 1024 px — dimensiuni egale, fără depășire orizontală, Cambridge deschide exercițiile. Rămân de verificat pe iPhone microfonul și reluarea simulării KOALA.

## Vocabular A1 · topics1

Lista completă reunește Starters și Movers în 21 de categorii tematice și 12 grupe gramaticale din PDF. Cele 999 de fișe unice pot apărea în mai multe categorii. Căutarea deschide grupurile cu rezultate. Rundele mixte de 10 rămân disponibile.

Verificat în Chromium la 375 px — 33 de grupuri, 999 de fișe unice, 47 la Animale, căutare, revenire și pornire rundă. La schimbarea ordinii datelor trebuie actualizați indicii VOCAB_TOPICS. Urmează verificarea pe iPhone, inclusiv Speaking și reluarea KOALA.

## A1 Vocabulary · english2

Toate cele 33 de titluri urmează PDF-ul în engleză. Meniul de vocabular, căutarea, indiciile, întrebările și feedbackul sunt în engleză. Traducerile rămân în română. Practise pornește până la 10 fișe din categoria aleasă. Names rămâne pentru consultare.

Verificat în Chromium la 375 px cu salvarea simulată — lista de 999, căutare, rundă mixtă, 10 întrebări Animals, continuare și Materials cu o singură fișă. Traducerile și apartenența la categorii au rămas identice. Urmează verificarea în Safari pe iPhone, inclusiv Speaking și reluarea KOALA.

## A1–A2 Grammar · grammar1

Sursa temelor este https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2. Cele 18 lecții au explicații, exemple și exerciții originale în engleză. Fiecare are 5 tipare cu câte 4 contexte. Testul ia 2 din fiecare tipar. Mixed test ia 10 teme diferite. Ultimul set se păstrează local pe elev și mod pentru a evita repetarea imediată. Feedbackul și recapitularea funcționează independent de salvarea răspunsurilor.

Verificat în Chromium la 375 px cu salvare simulată — 360 de enunțuri distincte, 38 de teste, blocarea alegerii, scoruri 10/10 și 0/10, recapitulare, fără repetări între două runde consecutive în același mod. Urmează verificarea pe iPhone a unei runde în cont, a microfonului Speaking și a reluării KOALA.

## Grammar · adaptive1

Fiecare lecție afișează acuratețea pe ultimele maximum 10 răspunsuri, inclusiv din teste mixte și adaptive. Istoricul vechi se folosește pentru temele identificabile. „These / This” nu are lecție corespondentă. Noile răspunsuri identifică regula și exemplul în jurnalul elevului. Păstrăm local rezultatele dacă salvarea online eșuează, fără retrimitere automată.

Adaptive test selectează 10 întrebări, până la 6 pentru dificultăți recente și restul din teme mai puțin lucrate. Cel mult 3 întrebări pe lecție și 2 pe regulă. Răspunsul corect scoate regula din prioritatea imediată. Ultimul set adaptiv este exclus în același browser cu stocare disponibilă.

Verificat în Chromium la 375 px cu baza simulată — 12 runde adaptive, exemplu nou pe regula greșită, istoric vechi, scoruri, lipsa repetărilor consecutive, separare între elevi și eroare de salvare. Urmează verificarea în cont pe iPhone a sincronizării, Speaking și reluării KOALA.

## Meniul elevului · simulare1

Butoanele se numesc „Simulare KOALA” și „Simulare Cambridge”. Grila și funcțiile rămân identice. Urmează verificările pe iPhone menționate anterior.

## 13 decembrie 2026 · retry1

Speaking așteaptă închiderea recunoașterii înainte de a permite o nouă încercare. Dacă lipsește evenimentul final, butonul se reactivează după 3 secunde. „Two apples in the first one” se validează corect.

În Chromium la 375 px am reprodus conflictul prin simularea eliberării întârziate a microfonului și am verificat reîncercările, ambele coșuri și revenirea fără eveniment final. Verificări locale suplimentare cu date simulate — Reading, blocarea Listening până la final, Vocabulary, Grammar și progres KOALA cu 35 de răspunsuri. Urmează confirmarea microfonului fizic în Safari și sincronizarea în cont.

## 13 decembrie · dict1

Pe iPhone, prima încercare folosește recunoașterea din browser dacă este disponibilă. Reîncercările și coșul următor folosesc un câmp pentru dictarea tastaturii sau răspuns scris. Transcrierea precedentă rămâne vizibilă la reîncercare. Se verifică textul, fără evaluarea pronunției. Pe alte dispozitive opțiunea este disponibilă separat.

Verificat cu evenimente simulate în Chromium. Deschis — confirmarea dictării reale pe iPhone, cu tastatura în limba engleză. Repornirea recunoașterii Safari rămâne ocolită.
