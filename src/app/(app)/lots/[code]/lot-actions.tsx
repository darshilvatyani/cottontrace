"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowLeftRight, BadgeCheck, FilePlus2, NotebookPen, QrCode, Shuffle } from "lucide-react";
import { certifyLotAction, recordEventAction } from "@/app/actions/lots";
import { createTransferAction } from "@/app/actions/transfers";
import { uploadDocumentAction } from "@/app/actions/documents";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { Modal } from "@/components/modal";
import { useLocale, useT } from "@/components/i18n-provider";
import { DOC_KINDS, EVENT_LABEL, type LotType } from "@/lib/domain";
import { docKindLabel, eventLabel, lotLabel } from "@/lib/i18n";

type Props = {
  lot: { id: string; code: string; type: string; status: string; available: number; unit: string };
  canOwn: boolean;
  canLog: boolean;
  purchased: boolean;
  individual: boolean;
  canAttach: boolean;
  canCertify: boolean;
  canPassport: boolean;
  hasPassport: boolean;
  receivers: { id: string; name: string; type: string; city: string }[];
  events: string[];
  nextTypes: LotType[];
};

type Result = { ok: true; data: { blockNumber?: number } } | { ok: false; error: string; rejected?: boolean };

export function LotActions(p: Props) {
  const router = useRouter();
  const [open, setOpen] = useState<null | "transfer" | "event" | "doc" | "certify">(null);
  const [pending, start] = useTransition();
  const t = useT();
  const locale = useLocale();
  const help = t("common.help");
  const unit = p.lot.unit === "kg" || p.lot.unit === "pcs" ? t(`unit.${p.lot.unit}`) : p.lot.unit;

  const done = (res: Result, msg: string) => {
    if (!res.ok) {
      toast.error(res.rejected ? t("common.rejected") : t("common.failed"), { description: res.error });
      return;
    }
    toast.success(msg, { description: res.data.blockNumber != null ? t("common.sealedIn", { n: res.data.blockNumber }) : undefined });
    setOpen(null);
    router.refresh();
  };

  const active = p.lot.status === "ACTIVE";
  const btn = "inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 h-10 text-sm font-semibold text-ink hover:border-ink-2 hover:-translate-y-px transition disabled:opacity-40 disabled:pointer-events-none";

  return (
    <div className="flex flex-wrap gap-2">
      {p.canOwn &&
        active &&
        p.nextTypes.map((nt) => (
          <Link
            key={nt}
            href={nt === "BALE" ? `/ginning?view=${p.lot.type === "LINT" ? "press" : "gin"}&from=${p.lot.id}` : `/lots/new?type=${nt}&from=${p.lot.id}`}
            title={t("act.transformHelp")}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo px-4 text-sm font-semibold text-paper shadow-[0_2px_0_0_#141b45] hover:bg-indigo-deep"
          >
            <Shuffle size={15} /> {nt === "BALE" && p.lot.type === "HARVEST_LOT" ? (locale === "hi" ? "जिनिंग शुरू करें" : "Start ginning") : t("act.transform", { type: lotLabel(nt, locale) })}
          </Link>
        ))}
      {p.canOwn && (p.purchased ? <Link href={`/inventory#${p.lot.code}`} className={btn}>
        <ArrowLeftRight size={15} /> {locale === "hi" ? "कपास का स्टॉक" : "Cotton inventory"}
      </Link> :
        <button className={btn} title={t("act.handoffHelp")} disabled={!active || !p.receivers.length} onClick={() => setOpen("transfer")}>
          <ArrowLeftRight size={15} /> {t("act.handoff")}
        </button>
      )}
      {p.canOwn && active && p.canLog && <Link className={btn} href={`/work?from=${p.lot.id}`}>
        <NotebookPen size={15} /> {locale === "hi" ? "काम दर्ज करें" : "Log work"}
      </Link>}
      {p.canOwn && p.events.length > 0 && (
        <button className={btn} title={t("act.eventHelp")} onClick={() => setOpen("event")}>
          <NotebookPen size={15} /> {t("act.event")}
        </button>
      )}
      {p.canAttach && (
        <button className={btn} title={t("act.docHelp")} onClick={() => setOpen("doc")}>
          <FilePlus2 size={15} /> {t("act.doc")}
        </button>
      )}
      {p.canCertify && (
        <button className={btn} title={t("act.certifyHelp")} onClick={() => setOpen("certify")}>
          <BadgeCheck size={15} /> {t("act.certify")}
        </button>
      )}
      {p.canPassport && (
        <Link
          href={`/passports/new?lot=${p.lot.code}`}
          title={t("act.passportHelp")}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-turmeric px-4 text-sm font-semibold text-ink shadow-[0_2px_0_0_#9b7412]"
        >
          <QrCode size={15} /> {p.hasPassport ? t("act.updatePassport") : t("act.issuePassport")}
        </Link>
      )}

      <Modal open={open === "transfer"} onClose={() => setOpen(null)} kicker="TransferContract · initiateTransfer" title={t("handoff.title", { code: p.lot.code })}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () =>
              done(await createTransferAction({ lotId: p.lot.id, toOrgId: String(f.get("to")), quantity: Number(f.get("qty")), note: String(f.get("note") || "") || undefined }), t("handoff.done")),
            );
          }}
        >
          <Field label={t("handoff.to")} help={t("handoff.toHelp")} helpLabel={help}>
            <Select name="to" required>
              {p.receivers.map((o) => (
                <option key={o.id} value={o.id}>{o.name} · {o.city}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("form.quantity")} hint={t("handoff.available", { n: p.lot.available, unit })} help={t("handoff.qtyHelp")} helpLabel={help}>
            <Input name="qty" type="number" step="any" min={0} readOnly={p.individual} defaultValue={p.lot.available} className="font-mono" />
            <p className="mt-1.5 text-xs text-muted">{p.individual ? (locale === "hi" ? "पूरी गाँठ भेजें।" : "This bale ships as one unit.") : t("handoff.split")}</p>
          </Field>
          <Field label={t("handoff.note")} help={t("handoff.noteHelp")} helpLabel={help}>
            <Input name="note" placeholder={t("handoff.notePh")} />
          </Field>
          <Button type="submit" disabled={pending} className="w-full">{pending ? t("common.submitting") : t("handoff.submit")}</Button>
        </form>
      </Modal>

      <Modal open={open === "event"} onClose={() => setOpen(null)} kicker="EventContract · recordEvent" title={t("event.title")}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () =>
              done(await recordEventAction({ lotId: p.lot.id, type: String(f.get("type")), title: String(f.get("title")), data: { notes: String(f.get("notes") || "") } }), t("event.done")),
            );
          }}
        >
          <Field label={t("event.type")} help={t("event.typeHelp")} helpLabel={help}>
            <Select name="type">
              {p.events.map((e) => (
                <option key={e} value={e}>{eventLabel(e, locale, EVENT_LABEL[e])}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("event.name")} help={t("event.nameHelp")} helpLabel={help}>
            <Input name="title" required placeholder={t("event.namePh")} />
          </Field>
          <Field label={t("event.notes")} help={t("event.notesHelp")} helpLabel={help}>
            <Textarea name="notes" placeholder={t("event.notesPh")} />
          </Field>
          <Button type="submit" disabled={pending} className="w-full">{pending ? t("common.submitting") : t("event.submit")}</Button>
        </form>
      </Modal>

      <Modal open={open === "doc"} onClose={() => setOpen(null)} kicker="DocumentContract · anchorDocument" title={t("doc.title")}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            f.set("lotId", p.lot.id);
            start(async () => done(await uploadDocumentAction(f), t("doc.done")));
          }}
        >
          <Field label={t("doc.file")} help={t("doc.fileHelp")} helpLabel={help}>
            <input name="file" type="file" required className="block w-full rounded-xl border border-dashed border-line bg-paper/60 p-3 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-paper" />
          </Field>
          <Field label={t("doc.kind")} help={t("doc.kindHelp")} helpLabel={help}>
            <Select name="kind">
              {DOC_KINDS.map((k) => (
                <option key={k} value={k}>{docKindLabel(k, locale)}</option>
              ))}
            </Select>
          </Field>
          <p className="text-xs text-muted">{t("doc.note")}</p>
          <Button type="submit" disabled={pending} className="w-full">{pending ? t("doc.submitting") : t("doc.submit")}</Button>
        </form>
      </Modal>

      <Modal open={open === "certify"} onClose={() => setOpen(null)} kicker="CertificationContract · certify" title={t("cert.title", { code: p.lot.code })}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => done(await certifyLotAction({ lotId: p.lot.id, standard: String(f.get("standard")), note: String(f.get("note") || "") }), t("cert.done")));
          }}
        >
          <Field label={t("cert.standard")} help={t("cert.standardHelp")} helpLabel={help}>
            <Input name="standard" required placeholder={t("cert.standardPh")} />
          </Field>
          <Field label={t("cert.note")} help={t("cert.noteHelp")} helpLabel={help}>
            <Textarea name="note" placeholder={t("cert.notePh")} />
          </Field>
          <Button type="submit" disabled={pending} className="w-full">{pending ? t("cert.submitting") : t("cert.submit")}</Button>
        </form>
      </Modal>
    </div>
  );
}
