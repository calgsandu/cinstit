-- Dupa ce produsele care difereau doar prin culoare sau memorie au fost unite
-- in variante, pagina de produs a inceput sa arate ca selector orice atribut
-- care difera intre variante: „grafica integrata", „rezolutia display-ului",
-- „greutate". Alea sunt diferente incidentale intre unitati, nu alegeri pe
-- care le face cumparatorul. Nu exista un semnal structural care sa le separe
-- (`tip_valoare = 'color'` prinde si „Viteza de imprimare color"), deci
-- marcam explicit atributele care sunt alegeri reale.
ALTER TABLE "atribute" ADD COLUMN IF NOT EXISTS "este_selector" boolean NOT NULL DEFAULT false;
--> statement-breakpoint
UPDATE "atribute" SET "este_selector" = true
 WHERE "nume" IN (
   'Culoare',
   'Culoare carcasa',
   'Culoare carcasă',
   'Culoare Curea',
   'Culoarea husei',
   'Culoare husa',
   'Culoare ușă',
   'Memoria RAM',
   'Memorie internă{GB}',
   'Capacitate stocare{GB}',
   'Capacitate stocare #1 {GB}'
 );
