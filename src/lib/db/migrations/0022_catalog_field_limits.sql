ALTER TABLE "produse" ALTER COLUMN "nume" TYPE varchar(512);
ALTER TABLE "produse" ALTER COLUMN "slug" TYPE varchar(512);
ALTER TABLE "produse" ALTER COLUMN "meta_title" TYPE varchar(512);
ALTER TABLE "produse" ALTER COLUMN "meta_description" TYPE varchar(2000);

ALTER TABLE "variante_produse" ALTER COLUMN "nume" TYPE varchar(512);
ALTER TABLE "variante_produse" ALTER COLUMN "slug" TYPE varchar(512);
ALTER TABLE "variante_produse" ALTER COLUMN "sku" TYPE varchar(255);

ALTER TABLE "branduri" ALTER COLUMN "nume" TYPE varchar(512);
ALTER TABLE "branduri" ALTER COLUMN "slug" TYPE varchar(512);

ALTER TABLE "imagini_produse" ALTER COLUMN "alt" TYPE varchar(512);

ALTER TABLE "iteme_comanda" ALTER COLUMN "nume_produs_snapshot" TYPE varchar(512);
ALTER TABLE "iteme_comanda" ALTER COLUMN "sku_produs_snapshot" TYPE varchar(255);

ALTER TABLE "atribute" ALTER COLUMN "nume" TYPE varchar(255);
ALTER TABLE "atribute" ALTER COLUMN "slug" TYPE varchar(255);

ALTER TABLE "valori_atribute" ALTER COLUMN "eticheta" TYPE varchar(255);
ALTER TABLE "valori_atribute" ALTER COLUMN "valoare" TYPE varchar(255);
ALTER TABLE "valori_atribute" ALTER COLUMN "unitate" TYPE varchar(50);
ALTER TABLE "valori_atribute" ALTER COLUMN "slug" TYPE varchar(255);
