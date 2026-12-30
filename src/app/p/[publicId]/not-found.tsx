import { getLocale } from "@/lib/i18n-server";
import { ButtonLink, Empty } from "@/components/ui";

export default async function MissingPassport() {
  const hi = await getLocale() === "hi";
  return <main className="mx-auto max-w-xl px-5 py-20">
    <Empty title={hi ? "पासपोर्ट उपलब्ध नहीं है" : "Passport unavailable"}
      action={<ButtonLink href="/scan">{hi ? "फिर स्कैन करें" : "Try another ID"}</ButtonLink>}>
      {hi ? "टैग पर लिखी आईडी जाँचें। केवल प्रकाशित पासपोर्ट दिखाई देते हैं।" :
        "Check the ID printed on the tag. Only published passports are available."}
    </Empty>
  </main>;
}
