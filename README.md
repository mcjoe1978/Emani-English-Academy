# EMANI ENGLISH ACADEMY

Aplicație web responsive pentru pregătirea Emei la KOALA Pre-A1. Interfața este construită pentru iPhone și desktop, cu autentificare Supabase și rezultate sincronizate.

## Publicare

GitHub Pages servește fișierele statice din rădăcina ramurii `main`. În repository settings, activează **Pages → Deploy from a branch → main → /(root)**. URL-ul așteptat este:

`https://mcjoe1978.github.io/Emani-English-Academy/`

## Supabase

Aplicația folosește URL-ul proiectului și cheia **publishable** în `app.js`. Cheia publishable este destinată clientelor publice. Nu adăuga niciodată `service_role`, secret API keys sau parole în acest repository.

Migrarea `supabase/migrations/20261211_academy_generator.sql` adaugă:

- numărul de întrebări disponibile doar după validarea sursei și a unității curriculare;
- un generator securizat, accesibil doar rolului autentificat `parent`, care verifică legătura părinte–elev;
- ponderare adaptivă după răspunsurile recente și evitarea întrebărilor rezolvate în ultimele 30 de zile;
- folosirea exclusivă a itemilor `verified`, din unități și surse aprobate și module active.

## Starea băncii de întrebări

La 11 decembrie 2026, banca Supabase conține 500 de ciorne, 0 itemi validați și 0 unități curriculare aprobate. Generatorul refuză să creeze teste până când există suficienți itemi validați. Itemii neverificați nu sunt serviți elevului.

KOALA 2027 Pre-A1 este descris de organizator ca probă de reading cu 35 de întrebări în 45 de minute. Banca existentă include întrebări separate de vocabular, ortografie și gramatică; trebuie auditată și aliniată înainte de activare.

## Conturi

Utilizatorii se autentifică prin Supabase Auth. Rolurile și legăturile părinte–elev vin din `public.academy_members`. Rezultatele și încercările sunt salvate în tabele cu RLS activ.

