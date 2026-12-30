"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { acceptWorkerInvitation, changePassportName } from "@/app/actions/work";
import { authClient } from "@/lib/auth-client";
import { useLocale, useT } from "@/components/i18n-provider";
import { Button, Input } from "@/components/ui";

export function WorkerSignOut() {
  const t = useT();
  const router = useRouter();
  return <Button variant="outline" onClick={async () => {
    await authClient.signOut();
    router.replace("/sign-in");
    router.refresh();
  }}>{t("shell.signOut")}</Button>;
}

export function WorkerInvite() {
  const hi = useLocale() === "hi";
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  const router = useRouter();
  return <details className="mt-5 rounded-xl border border-line bg-card p-4">
    <summary className="cursor-pointer font-semibold text-indigo">{hi ? "श्रमिक का आमंत्रण कोड है?" : "Have a worker invitation?"}</summary>
    <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={e => {
      e.preventDefault();
      const code = String(new FormData(e.currentTarget).get("code"));
      start(async () => {
        const result = await acceptWorkerInvitation(code);
        if (!result.ok) return setError(true);
        router.replace("/worker");
        router.refresh();
      });
    }}>
      <label className="grid flex-1 gap-1 text-sm">{hi ? "एक बार इस्तेमाल होने वाला कोड" : "One-time code"}
        <Input name="code" required autoComplete="off" maxLength={30} />
      </label>
      <Button disabled={busy}>{hi ? "श्रमिक के रूप में जुड़ें" : "Join as worker"}</Button>
    </form>
    {error && <p role="alert" className="mt-2 text-sm text-madder">{hi ? "कोड जाँचें या नया कोड माँगें।" : "Check the invitation or ask for a new code."}</p>}
  </details>;
}

export function PublicCredit({ current }: { current: string | null }) {
  const hi = useLocale() === "hi";
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [name, setName] = useState(current ?? "");
  const save = (value: string) => start(async () => {
    setMessage("");
    const result = await changePassportName(value);
    if (!result.ok) return setMessage(hi ? "केवल नाम लिखें। अंक या संपर्क विवरण हटा दें।" : result.error);
    setName(result.data);
    setMessage(hi ? "पसंद सहेजी गई।" : "Preference saved.");
  });
  return <details className="mt-6 max-w-3xl rounded-2xl border border-line bg-card p-5">
    <summary className="cursor-pointer font-semibold">{hi ? "पासपोर्ट पर मेरा नाम" : "My name on product passports"} · {current || (hi ? "गुमनाम" : "Anonymous")}</summary>
    <p className="mt-2 text-sm text-muted">{hi
      ? "डिफ़ॉल्ट रूप से आपका नाम छिपा है। यहाँ चुना नाम आपके सभी पुराने और नए योगदानों के साथ सार्वजनिक होगा। आप इसे कभी भी हटा सकते हैं।"
      : "By default your name stays hidden. A name you publish here appears on all your past and future contributions. You can remove it at any time."}</p>
    <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); save(name); }}>
      <label className="grid flex-1 gap-1 text-sm">{hi ? "सार्वजनिक नाम" : "Public display name"}
        <Input required maxLength={40} autoComplete="off" value={name} onChange={e => setName(e.target.value)} />
      </label>
      <Button disabled={pending}>{hi ? "नाम प्रकाशित करें" : "Publish name"}</Button>
      {current && <Button type="button" variant="outline" disabled={pending} onClick={() => save("")}>{hi ? "नाम हटाएँ" : "Remove name"}</Button>}
    </form>
    <p role="status" className="mt-1 text-sm">{message}</p>
  </details>;
}
