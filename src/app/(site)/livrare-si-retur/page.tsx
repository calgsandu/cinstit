import type { Metadata } from "next";
import { LegalPageShell } from "@/components/site/LegalPageShell";

export const metadata: Metadata = {
  title: "Livrare si retur",
  description: "Informatii despre livrare, plata, retur si recuperarea sumelor pentru comenzile online.",
};

export default function ShippingReturnsPage() {
  return (
    <LegalPageShell
      kicker="Livrare, plata, retur"
      title="Livrare si retur"
      description="Pagina publica pentru termenele operationale, conditiile de livrare si politica de retur."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Livrare</h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Livrarea este disponibila la adresa indicata de client in checkout. Costul, intervalul
          estimativ si eventualele exceptii logistice sunt afisate inainte de finalizarea comenzii.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Achitare</h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Plata online este procesata prin MAIB e-commerce. Redirect-ul din browser este doar un
          pas de experienta; confirmarea reala a platii este facuta dupa callback-ul securizat si,
          la nevoie, prin verificare server-to-server.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Retur si rambursare</h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Cererile de retur sunt analizate conform categoriei de produs si legislatiei aplicabile.
          Dupa aprobarea returului, rambursarea se initiaza pe traseul operational acceptat, iar
          clientul este notificat cu statusul actualizat.
        </p>
      </section>
    </LegalPageShell>
  );
}

