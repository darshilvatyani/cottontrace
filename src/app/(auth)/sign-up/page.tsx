"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { signUp } from "@/lib/auth-client";
import { Button, Field, Input, Kicker } from "@/components/ui";
import { useT } from "@/components/i18n-provider";

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await signUp.email(form);
    setBusy(false);
    if (error) return toast.error(error.message ?? t("auth.createFailed"));
    router.push("/onboarding");
    router.refresh();
  }

  return (
    <div>
      <Kicker>{t("auth.joinKicker")}</Kicker>
      <h1 className="mt-2 font-display text-5xl tracking-tight">{t("auth.createTitle")}</h1>
      <p className="mt-2 text-ink-2">
        {t("auth.haveAccount")} <Link href="/sign-in" className="font-semibold text-indigo underline-offset-4 hover:underline">{t("auth.signIn")}</Link>
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label={t("auth.fullName")} help={t("auth.fullNameHelp")} helpLabel={t("common.help")}>
          <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ramesh Patel" />
        </Field>
        <Field label={t("auth.workEmail")} help={t("auth.workEmailHelp")} helpLabel={t("common.help")}>
          <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@farm.in" />
        </Field>
        <Field label={t("auth.password")} hint={t("auth.passwordMin")} help={t("auth.newPasswordHelp")} helpLabel={t("common.help")}>
          <Input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy ? t("auth.creating") : t("auth.continue")} <ArrowRight size={15} />
        </Button>
        <p className="text-xs leading-relaxed text-muted">{t("auth.nextStep")}</p>
      </form>
    </div>
  );
}
