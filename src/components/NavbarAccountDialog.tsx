"use client";

import { useState } from "react";
import { ArrowRight, Chrome, Lock, Mail, User } from "lucide-react";
import { createPortal } from "react-dom";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { useNavbar } from "@/context/NavbarContext";

const NavbarAccountDialog = () => {
  const { accountDialogOpen, closeAccountDialog } = useNavbar();
  const [mode, setMode] = useState<"login" | "signup">("login");

  if (!accountDialogOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <AccessibleDialog
      title="Intra in cont"
      onClose={closeAccountDialog}
      panelClassName="max-w-[34rem] rounded-[2rem] border border-cinstit-brown/10 bg-cinstit-secondary shadow-[0_30px_60px_-34px_rgba(78,31,0,0.45)]"
      headerClassName="rounded-t-[2rem] border-b border-cinstit-brown/8 bg-cinstit-secondary/98 px-6 py-5"
      titleClassName="text-2xl font-semibold text-cinstit-brown"
    >
      <div className="space-y-5 p-6 pt-5 sm:p-7">
        <div className="space-y-2">
          <p className="section-kicker text-cinstit-browndeschis/72">
            {mode === "login" ? "Autentificare" : "Creare cont"}
          </p>
          <p className="text-sm leading-6 text-cinstit-browndeschis/85 sm:text-base">
            {mode === "login"
              ? "Intra in cont pentru a vedea comenzile, favoritele si pasii urmatori din checkout."
              : "Creeaza rapid un cont nou ca sa salvezi produse, sa urmaresti comenzile si sa continui checkout-ul mai usor."}
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-full border border-cinstit-brown/10 bg-white/55 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
              mode === "login"
                ? "bg-cinstit-brown text-cinstit-secondary"
                : "text-cinstit-brown/70 hover:bg-cinstit-secondary/70"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
              mode === "signup"
                ? "bg-cinstit-brown text-cinstit-secondary"
                : "text-cinstit-brown/70 hover:bg-cinstit-secondary/70"
            }`}
          >
            Creeaza cont
          </button>
        </div>

        <form className="space-y-4">
          {mode === "signup" && (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Nume
              </span>
              <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                <User className="h-5 w-5 text-cinstit-brown/60" />
                <input
                  type="text"
                  placeholder="Numele tau"
                  className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                />
              </span>
            </label>
          )}

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
              Email
            </span>
            <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
              <Mail className="h-5 w-5 text-cinstit-brown/60" />
              <input
                type="email"
                placeholder="nume@exemplu.com"
                className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
              Parola
            </span>
            <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
              <Lock className="h-5 w-5 text-cinstit-brown/60" />
              <input
                type="password"
                placeholder="Introdu parola"
                className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
              />
            </span>
          </label>

          {mode === "signup" && (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Confirma parola
              </span>
              <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                <Lock className="h-5 w-5 text-cinstit-brown/60" />
                <input
                  type="password"
                  placeholder="Repeta parola"
                  className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                />
              </span>
            </label>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="submit"
              className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35"
            >
              <span>{mode === "login" ? "Continua" : "Creeaza contul"}</span>
              <ArrowRight className="h-5 w-5" />
            </button>

            {mode === "login" && (
              <button
                type="button"
                className="w-full text-center text-sm font-semibold text-cinstit-brown/75 transition hover:text-cinstit-brown"
              >
                Ai uitat parola?
              </button>
            )}
          </div>
        </form>

        <div className="relative flex items-center justify-center py-1">
          <div className="absolute inset-x-0 top-1/2 h-px bg-cinstit-brown/10" />
          <span className="relative inline-flex bg-cinstit-secondary px-3 text-sm font-semibold text-cinstit-browndeschis">
            sau
          </span>
        </div>

        <button
          type="button"
          className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-3 rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-base font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
        >
          <Chrome className="h-5 w-5" />
          <span>{mode === "login" ? "Continua cu Google" : "Creeaza cont cu Google"}</span>
        </button>
      </div>
    </AccessibleDialog>,
    document.body,
  );
};

export default NavbarAccountDialog;
