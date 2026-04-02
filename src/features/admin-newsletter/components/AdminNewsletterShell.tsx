"use client";

import { useDeferredValue, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  Eye,
  LoaderCircle,
  RotateCcw,
  Search,
  Send,
  Users,
} from "lucide-react";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { StatChip } from "@/components/admin/StatChip";
import { SummaryCard } from "@/components/admin/SummaryCard";
import {
  AdminFormField,
  AdminPageHeader,
  adminGhostButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import {
  sendAdminNewsletterAction,
  unsubscribeNewsletterSubscriberAction,
} from "@/features/admin-newsletter/actions";
import { CopyValueButton } from "@/features/admin-newsletter/components/CopyValueButton";
import { adminToastDisplayOptions } from "@/lib/admin/toast";
import type { AdminNewsletterSubscriber } from "@/features/admin-newsletter/types";
import type { PaginationView } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { toast } from "react-toastify";

type AdminNewsletterShellProps = {
  subscribers: AdminNewsletterSubscriber[];
  pagination: PaginationView;
  searchTerm: string;
  allEmails: string[];
  stats: {
    totalSubscribers: number;
    welcomeEmailsSent: number;
    filteredSubscribers: number;
    unsubscribedTotal?: number;
  };
  template: {
    subject: string;
    text: string;
    html: string;
  };
};

export function AdminNewsletterShell({
  subscribers,
  pagination,
  searchTerm,
  allEmails,
  stats,
  template,
}: AdminNewsletterShellProps) {
  const router = useRouter();
  const [subject, setSubject] = useState(template.subject);
  const [text, setText] = useState(template.text);
  const [html, setHtml] = useState(template.html);
  const [pendingLabel, setPendingLabel] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [activeView, setActiveView] = useState<"editor" | "subscribers">(
    "editor",
  );
  const deferredHtml = useDeferredValue(html);
  const isDirty =
    subject !== template.subject ||
    text !== template.text ||
    html !== template.html;
  const editorQuickActionClass =
    "h-12 w-full justify-start rounded-[1.1rem] border border-cinstit-brown/12 bg-cinstit-secondary/34 px-4 text-sm font-semibold text-cinstit-brown shadow-[0_10px_30px_-24px_rgba(78,31,0,0.38)] hover:-translate-y-0.5 hover:border-cinstit-main/30 hover:bg-white disabled:opacity-45";

  const handleSend = (recipients: string[], label: string, confirmAll = false) => {
    if (confirmAll && !window.confirm("Trimiti newsletter-ul catre toti abonatii?")) {
      return;
    }

    setPendingLabel(label);

    startTransition(async () => {
      const result = await sendAdminNewsletterAction({
        recipients,
        subject,
        text,
        html,
      });

      if (result.ok) {
        toast.success(result.message, adminToastDisplayOptions);
      } else {
        toast.error(result.message, adminToastDisplayOptions);
      }
      if (result.ok) {
        router.refresh();
      }
      setPendingLabel(null);
    });
  };

  const handleManualUnsubscribe = (
    subscriberId: number,
    email: string,
    label: string,
  ) => {
    if (
      !window.confirm(
        `Dezabonezi manual ${email} din newsletter? Persoana nu va mai primi campanii viitoare.`,
      )
    ) {
      return;
    }

    setPendingLabel(label);

    startTransition(async () => {
      const result = await unsubscribeNewsletterSubscriberAction({
        subscriberId,
      });

      if (result.ok) {
        toast.success(result.message, adminToastDisplayOptions);
      } else {
        toast.error(result.message, adminToastDisplayOptions);
      }
      if (result.ok) {
        router.refresh();
      }
      setPendingLabel(null);
    });
  };

  const handleResetTemplate = () => {
    setSubject(template.subject);
    setText(template.text);
    setHtml(template.html);
  };

  const formatNewsletterDate = (value: string | null) => {
    if (!value) {
      return "-";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return new Intl.DateTimeFormat("ro-MD", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  };

  return (
    <AdminGrid>
      <AdminPanel className="overflow-hidden p-4 md:p-8">
        <AdminPageHeader
          title="Newsletter"
          description="Gestioneaza continutul newsletter-ului si lista abonatilor din aceeasi pagina."
          actions={
            <>
              {activeView === "editor" ? (
                <button
                  type="button"
                  className={adminPrimaryButtonClass}
                  disabled={isPending || allEmails.length === 0}
                  onClick={() =>
                    handleSend(
                      allEmails,
                      "Trimit newsletter-ul catre toti...",
                      true,
                    )
                  }
                >
                  {isPending &&
                  pendingLabel === "Trimit newsletter-ul catre toti..." ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Trimite prin Resend
                </button>
              ) : null}
              <Link
                href="/dashboard/utilizatori"
                className={adminSecondaryButtonClass}
              >
                <Users className="h-4 w-4" />
                Inapoi la utilizatori
              </Link>
            </>
          }
        />

        <div className="mb-6 rounded-[1.6rem] border border-cinstit-brown/12 bg-white/85 p-3">
          <div className="inline-flex rounded-full border border-cinstit-brown/12 bg-cinstit-secondary/40 p-1">
            <button
              type="button"
              onClick={() => setActiveView("editor")}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                activeView === "editor"
                  ? "bg-cinstit-brown text-cinstit-secondary shadow-sm"
                  : "text-cinstit-brown/72 hover:bg-white/70",
              )}
            >
              Editor email
            </button>
            <button
              type="button"
              onClick={() => setActiveView("subscribers")}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                activeView === "subscribers"
                  ? "bg-cinstit-brown text-cinstit-secondary shadow-sm"
                  : "text-cinstit-brown/72 hover:bg-white/70",
              )}
            >
              Abonati newsletter ({stats.totalSubscribers})
            </button>
          </div>
        </div>

        {activeView === "editor" ? (
          <>
            <div className="mb-8 grid grid-cols-1 gap-4 xl:grid-cols-3">
              <SummaryCard
                icon={<Send className="h-5 w-5" />}
                title="Canal"
                value="Resend"
                subtitle="HTML complet + text fallback"
              />
              <SummaryCard
                icon={<Users className="h-5 w-5" />}
                title="Destinatari"
                value={allEmails.length.toString()}
                subtitle="Abonati disponibili pentru trimitere"
              />
              <SummaryCard
                icon={<Eye className="h-5 w-5" />}
                title="Stare Editor"
                value={isDirty ? "Editat" : "De baza"}
                subtitle="Preview-ul se actualizeaza live"
              />
            </div>

            <section className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
              <div className="rounded-[1.8rem] border border-cinstit-brown/12 bg-white/85 p-5 md:p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h2 className="font-anton text-2xl text-cinstit-brown">
                      Editor newsletter
                    </h2>
                    <p className="mt-2 max-w-[70ch] text-sm leading-6 text-cinstit-browndeschis/80">
                      Editezi exact continutul care pleaca prin Resend. Pastreaza
                      subiectul clar, un text fallback scurt si HTML-ul final pentru
                      designul emailului.
                    </p>
                  </div>

                  <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 md:max-w-[26rem]">
                    <button
                      type="button"
                      onClick={handleResetTemplate}
                      disabled={!isDirty}
                      className={cn(adminGhostButtonClass, editorQuickActionClass)}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Reseteaza baza
                    </button>
                    <CopyValueButton
                      value={subject}
                      idleLabel="Copiaza subiectul"
                      className={editorQuickActionClass}
                    />
                    <CopyValueButton
                      value={text}
                      idleLabel="Copiaza textul"
                      className={editorQuickActionClass}
                    />
                    <CopyValueButton
                      value={html}
                      idleLabel="Copiaza HTML"
                      className={editorQuickActionClass}
                    />
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <AdminFormField
                    label="Subject"
                    htmlFor="newsletter-subject"
                    hint="Acesta va aparea in inbox-ul clientului."
                    counter={`${subject.trim().length} caractere`}
                  >
                    <input
                      id="newsletter-subject"
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                      className={adminInputClass}
                    />
                  </AdminFormField>

                  <AdminFormField
                    label="Text fallback"
                    htmlFor="newsletter-text"
                    hint="Versiunea simpla folosita de clientii de email care nu randau HTML-ul complet."
                    counter={`${text.length} caractere`}
                  >
                    <textarea
                      id="newsletter-text"
                      value={text}
                      onChange={(event) => setText(event.target.value)}
                      rows={8}
                      className={adminInputClass}
                    />
                  </AdminFormField>

                  <AdminFormField
                    label="HTML newsletter"
                    htmlFor="newsletter-html"
                    hint="Aici ramane designul final trimis prin Resend."
                    counter={`${html.length} caractere`}
                  >
                    <textarea
                      id="newsletter-html"
                      value={html}
                      onChange={(event) => setHtml(event.target.value)}
                      rows={18}
                      className={adminInputClass}
                    />
                  </AdminFormField>
                </div>
              </div>

              <div className="rounded-[1.8rem] border border-cinstit-brown/12 bg-white/85 p-5 md:p-6">
                <div>
                  <div>
                    <h2 className="font-anton text-2xl text-cinstit-brown">
                      Preview live
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/80">
                      Vezi rapid cum arata HTML-ul inainte de trimitere. Preview-ul
                      urmareste continutul din editor.
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-[1.4rem] border border-cinstit-brown/12 bg-cinstit-secondary/25 p-3">
                  <iframe
                    title="Preview newsletter"
                    srcDoc={deferredHtml}
                    sandbox=""
                    className="h-[680px] w-full rounded-[1rem] border border-cinstit-brown/10 bg-white"
                  />
                </div>
              </div>
            </section>
          </>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-12 gap-3 sm:gap-4">
              <div className="col-span-12 lg:col-span-5">
                <form
                  className="flex flex-col gap-3 sm:flex-row"
                  action="/dashboard/newsletter"
                  method="get"
                >
                  <div className="relative flex-1">
                    <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
                      <Search className="h-5 w-5 stroke-[2.5px]" />
                    </div>
                    <input
                      type="search"
                      name="q"
                      defaultValue={searchTerm}
                      placeholder="Cauta dupa email..."
                      className="w-full rounded-full border-2 border-cinstit-brown/30 bg-white py-3 pl-12 pr-4 font-medium text-cinstit-brown placeholder:text-cinstit-brown/50 focus:border-cinstit-brown focus:outline-none"
                    />
                  </div>
                  <button type="submit" className={adminSecondaryButtonClass}>
                    Cauta
                  </button>
                  {searchTerm ? (
                    <Link
                      href="/dashboard/newsletter"
                      className={adminSecondaryButtonClass}
                    >
                      Reseteaza
                    </Link>
                  ) : null}
                </form>
                <p className="mt-3 text-xs leading-5 text-cinstit-browndeschis/72">
                  Aici vezi abonatii si poti trimite rapid newsletter-ul catre o
                  singura persoana.
                </p>
              </div>

              <div className="col-span-12 lg:col-span-7">
                <div className="grid grid-cols-3 gap-2 lg:ml-auto lg:max-w-[560px]">
                  <StatChip label="Total" value={stats.totalSubscribers.toString()} />
                  <StatChip
                    label="Welcome"
                    value={stats.welcomeEmailsSent.toString()}
                  />
                  <StatChip
                    label="Filtrate"
                    value={stats.filteredSubscribers.toString()}
                  />
                </div>
                {typeof stats.unsubscribedTotal === "number" ? (
                  <p className="mt-3 text-right text-xs leading-5 text-cinstit-browndeschis/72">
                    Dezabonati total: {stats.unsubscribedTotal}
                  </p>
                ) : null}
              </div>
            </div>

            <ListPagination pagination={pagination} className="mb-6 mt-0" />

            <div className="space-y-4">
              {subscribers.length === 0 ? (
                <EmptyState
                  title="Nu exista abonati pentru cautarea curenta."
                  description="Reseteaza cautarea pentru a vedea toate adresele abonate la newsletter."
                />
              ) : (
                subscribers.map((subscriber) => {
                  const rowPendingLabel = `Trimit newsletter-ul catre ${subscriber.email}...`;
                  const rowUnsubscribeLabel = `Dezabonez ${subscriber.email}...`;

                  return (
                    <article
                      key={subscriber.id}
                      className="rounded-[1.6rem] border border-cinstit-brown/12 bg-white px-5 py-5"
                    >
                      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cinstit-brown/48">
                            Abonat newsletter
                          </p>
                          <h2 className="mt-2 truncate font-anton text-2xl text-cinstit-brown">
                            {subscriber.email}
                          </h2>
                          <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/75">
                            Abonat: {formatNewsletterDate(subscriber.subscribedAt)} ·
                            Consimtamant: {subscriber.consentSource ?? "-"} ·
                            Versiune: {subscriber.consentTextVersion ?? "-"}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            className={adminPrimaryButtonClass}
                            onClick={() =>
                              handleSend([subscriber.email], rowPendingLabel)
                            }
                          >
                            {isPending && pendingLabel === rowPendingLabel ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Send className="h-4 w-4" />
                            )}
                            Trimite
                          </button>
                          <CopyValueButton
                            value={subscriber.email}
                            idleLabel="Copiaza emailul"
                          />
                          <button
                            type="button"
                            disabled={isPending}
                            className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                            onClick={() =>
                              handleManualUnsubscribe(
                                subscriber.id,
                                subscriber.email,
                                rowUnsubscribeLabel,
                              )
                            }
                          >
                            {isPending && pendingLabel === rowUnsubscribeLabel ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Ban className="h-4 w-4" />
                            )}
                            Dezaboneaza
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </>
        )}
      </AdminPanel>
    </AdminGrid>
  );
}
