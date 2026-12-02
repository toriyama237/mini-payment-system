"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import { describeError } from "@/lib/api-client";
import { parseWholeNumber } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";
import { Spinner } from "./icons";

const field =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

export function CreateAccount({ onOpen }: { onOpen: (userId: number) => void }) {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const balance = parseWholeNumber(String(form.get("balance")));
    if (balance === null) return setError(t("create.errorBalance"));

    setBusy(true);
    setError(null);
    try {
      const user = await api.createUser(String(form.get("name")), balance);
      onOpen(user.id);
    } catch (problem) {
      setError(describeError(problem, t, t("create.errorGeneric")));
    } finally {
      setBusy(false);
    }
  }

  async function openExisting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = parseWholeNumber(String(new FormData(event.currentTarget).get("id")));
    if (!id) return setError(t("existing.errorMissing"));
    try {
      await api.getUser(id);
      onOpen(id);
    } catch {
      setError(t("existing.errorNotFound", { id }));
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={createAccount} className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">{t("create.title")}</h2>
        <p className="mt-1 text-sm text-slate-600">{t("create.subtitle")}</p>
        <label className="mt-5 block text-sm font-medium">
          {t("create.name")}
          <input name="name" required maxLength={100} autoComplete="name" className={field} />
        </label>
        <label className="mt-4 block text-sm font-medium">
          {t("create.balance")}
          <input name="balance" required inputMode="numeric" defaultValue="100000" className={field} />
        </label>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 px-4 py-3 font-semibold text-white shadow-lg shadow-emerald-700/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-70"
        >
          {busy && <Spinner />}
          {busy ? t("create.submitting") : t("create.submit")}
        </button>
      </form>

      <form onSubmit={openExisting} className="flex animate-fade-up items-end gap-3 text-sm [animation-delay:120ms]">
        <label className="flex-1 font-medium">
          {t("existing.label")}
          <input name="id" inputMode="numeric" className={field} />
        </label>
        <button className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium transition hover:bg-slate-100 active:scale-95">
          {t("existing.open")}
        </button>
      </form>
    </div>
  );
}
