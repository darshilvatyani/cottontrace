import Link from "next/link";
import { getLocale } from "@/lib/i18n-server";
import { LanguageToggle } from "@/components/i18n-provider";
import { Logo } from "@/components/stage-icon";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Process guide · प्रक्रिया गाइड" };

export default async function Guide() {
  const hi = await getLocale() === "hi";
  const tr = (en: string, hindi: string) => hi ? hindi : en;
  const steps = [
    ["/lots/new?type=SEED_LOT", tr("Farmer · Register seed", "किसान · बीज दर्ज करें"),
      tr("Create a seed lot. Enter its variety, weight and field. Use the same lot for cultivation records.", "बीज का लॉट बनाएँ। किस्म, वज़न और खेत दर्ज करें। खेती का सारा काम इसी लॉट पर दर्ज करें।")],
    ["/work", tr("Farmer · Record cultivation", "किसान · खेती का काम दर्ज करें"),
      tr("In Farming & workers, choose the seed lot and work date. Record ploughing, dry or irrigated sowing, germination, field work, flowering and picking.", "खेती और श्रमिक में बीज का लॉट और तारीख चुनें। जुताई, सूखी या सिंचित बुवाई, अंकुरण, खेत का काम, फूल आना और तुड़ाई दर्ज करें।")],
    ["/worker", tr("Worker · Add a contribution", "श्रमिक · अपना योगदान जोड़ें"),
      tr("The supervisor registers workers and assigns lots. Enter the invitation code during account setup. In My work, select the lot, task and date, then save. Check History. A public name is optional.", "पर्यवेक्षक श्रमिक को पंजीकृत कर लॉट सौंपता है। खाता बनाते समय आमंत्रण कोड डालें। मेरा काम में लॉट, काम और तारीख चुनकर सहेजें। इतिहास में जाँचें। सार्वजनिक नाम देना वैकल्पिक है।")],
    ["/mandi", tr("Farmer · Register the harvest and arrival", "किसान · फ़सल और आवक दर्ज करें"),
      tr("Create a harvest lot from the seed lot. In Mandi, choose the market and enter the vehicle and estimated weight for this delivery. The officer confirms arrival.", "बीज के लॉट से फ़सल का लॉट बनाएँ। मंडी चुनकर इस खेप का वाहन और अनुमानित वज़न लिखें। मंडी अधिकारी आवक की पुष्टि करेगा।")],
    ["/auctions", tr("Mandi officer and traders · Auction", "मंडी अधिकारी और व्यापारी · नीलामी"),
      tr("The officer checks moisture and grade, then lists the arrival under a current rate schedule. Licensed traders bid. The officer reviews and awards the highest eligible bid.", "अधिकारी नमी और ग्रेड जाँचकर लागू दरों पर नीलामी शुरू करता है। लाइसेंस वाले व्यापारी बोली लगाते हैं। अधिकारी सबसे ऊँची पात्र बोली की जाँच कर उसे स्वीकार करता है।")],
    ["/settlements", tr("Trader and farmer · Weigh and settle", "व्यापारी और किसान · तौल और भुगतान"),
      tr("The buyer enters actual weight, checks the bill and records payment. The farmer confirms receipt only after receiving the money, or reports a discrepancy.", "खरीदार सही वज़न दर्ज करता है, बिल जाँचता है और भुगतान का विवरण भरता है। किसान पैसे मिलने पर ही प्राप्ति की पुष्टि करे या अंतर की सूचना दे।")],
    ["/inventory", tr("Trader · Send cotton", "व्यापारी · कपास भेजें"),
      tr("Choose purchased cotton and a licensed processor. Enter the quantity and resale rate. The processor accepts the delivery in Handoffs.", "खरीदा कपास और लाइसेंस वाला प्रसंस्करण केंद्र चुनें। मात्रा और बिक्री दर लिखें। केंद्र हस्तांतरण में खेप स्वीकार करे।")],
    ["/ginning", tr("Ginner · Separate and press", "जिनर · जिनिंग और प्रेसिंग"),
      tr("Record the weight of raw cotton, lint and cottonseed. Select lint of one grade for each bale, record storage and send the bale onward.", "कपास, रुई और बिनौले का वज़न दर्ज करें। एक ग्रेड की रुई से गठान बनाएँ। भंडारण दर्ज करके गठान आगे भेजें।")],
    ["/lots", tr("Mills and factory · Make the garment", "मिल और कारखाना · परिधान बनाएँ"),
      tr("Accept each delivery before using it. Link the input lots when recording blending, spinning, fabric production, dyeing if used, and the finished garment batch.", "हर खेप पहले स्वीकार करें। मिश्रण, कताई, बुनाई, ज़रूरत हो तो रंगाई और तैयार परिधान का बैच दर्ज करते समय स्रोत लॉट जोड़ें।")],
    ["/passports", tr("Owner · Issue a passport", "मालिक · पासपोर्ट जारी करें"),
      tr("The brand or garment factory that owns the finished batch opens Passports. Review the public description, colour, sizes and care instructions. Publish and print the QR tag.", "तैयार बैच का मालिक ब्रांड या कारखाना पासपोर्ट खोले। सार्वजनिक विवरण, रंग, आकार और देखभाल के निर्देश जाँचें। पासपोर्ट जारी करके क्यूआर टैग छापें।")],
    ["/scan", tr("Customer · Trace a product", "ग्राहक · उत्पाद की यात्रा देखें"),
      tr("Scan the tag or enter its ID. Follow source lots back to the farm, check contributions and read the ledger result. No sign-in is needed.", "टैग स्कैन करें या उसकी आईडी डालें। स्रोत लॉट से खेत तक की यात्रा, योगदान और लेजर की जाँच देखें। लॉग इन की ज़रूरत नहीं है।")],
  ];
  return <main className="mx-auto w-full max-w-3xl px-5 py-8">
    <header className="mb-10 flex items-center justify-between">
      <Link className="flex items-center gap-2 font-display text-xl" href="/"><Logo />CottonTrace</Link><LanguageToggle />
    </header>
    <h1 className="font-display text-4xl">{tr("From cotton seed to QR tag", "कपास के बीज से क्यूआर टैग तक")}</h1>
    <p className="mt-3 text-ink-2">{tr("Select a step to open its screen. Sign in with the role shown for that step.", "स्क्रीन खोलने के लिए चरण चुनें। उस चरण में दी गई भूमिका से लॉग इन करें।")}</p>
    <ol className="my-7 divide-y divide-line rounded-2xl border border-line bg-card">
      {steps.map(([href, title, body], i) => <li key={href} className="flex gap-4 p-5">
        <span className="font-mono text-sm text-madder">{String(i + 1).padStart(2, "0")}</span>
        <div><Link className="font-semibold text-indigo hover:underline" href={href}>{title} →</Link><p className="mt-1 text-sm leading-relaxed text-ink-2">{body}</p></div>
      </li>)}
    </ol>
    <ButtonLink href="/scan">{tr("Open a passport", "पासपोर्ट खोलें")}</ButtonLink>
  </main>;
}
