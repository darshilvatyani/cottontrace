// English / Hindi strings, plus plain-language help for every entry field.
// Shared by server components (via i18n-server.ts) and client components (via useT()).

import type { LotType, OrgType, Role } from "./domain";

export type Locale = "en" | "hi";
export const LOCALES: Locale[] = ["en", "hi"];
export const LOCALE_COOKIE = "ct-locale";

export function parseLocale(v: string | null | undefined): Locale {
  return v === "hi" ? "hi" : "en";
}

const en = {
  // language toggle
  "lang.label": "Language",

  // app shell
  "nav.material": "Material",
  "nav.trust": "Trust",
  "nav.consumers": "Consumers",
  "nav.mandi": "Mandi",
  "onb.restricted": "Farms, gins, traders and mandis require private access.",
  "nav.overview": "Overview",
  "nav.lots": "Lots & Genealogy",
  "nav.handoffs": "Handoffs",
  "nav.map": "Supply Map",
  "nav.ledger": "Ledger Explorer",
  "nav.documents": "Documents",
  "nav.iot": "IoT Sensors",
  "nav.insights": "AI Insights",
  "nav.passports": "Product Passports",
  "nav.network": "Network",
  "shell.block": "Block #{n}",
  "shell.signOut": "Sign out",
  "shell.openMenu": "Open menu",
  "shell.closeMenu": "Close menu",
  "shell.collapse": "Collapse sidebar",
  "shell.expand": "Expand sidebar",

  // shared
  "common.select": "Select…",
  "common.none": "— none —",
  "common.example": "e.g. {x}",
  "common.submitting": "Submitting…",
  "common.rejected": "Rejected by smart contract",
  "common.failed": "Action failed",
  "common.sealedIn": "Sealed in block #{n}",
  "common.help": "What is this?",
  "unit.kg": "kg",
  "unit.pcs": "pcs",

  // sign in / sign up
  "auth.welcome": "Welcome back",
  "auth.signIn": "Sign in",
  "auth.newHere": "New to the network?",
  "auth.createAccount": "Create an account",
  "auth.email": "Email",
  "auth.emailHelp": "The email address you used when you created your account.",
  "auth.password": "Password",
  "auth.passwordHelp": "Your secret password. Do not share it with anyone.",
  "auth.signingIn": "Signing in…",
  "auth.signInFailed": "Could not sign in",
  "auth.demo": "or step into a demo role · password",
  "auth.joinKicker": "Join the cotton-channel",
  "auth.createTitle": "Create account",
  "auth.haveAccount": "Already a member?",
  "auth.fullName": "Full name",
  "auth.fullNameHelp": "Your name as other people in the supply chain know you.",
  "auth.workEmail": "Work email",
  "auth.workEmailHelp": "An email address you can open. You will use it to sign in.",
  "auth.passwordMin": "min. 8 characters",
  "auth.newPasswordHelp": "Choose a password of at least 8 letters or numbers. Write it down somewhere safe.",
  "auth.creating": "Creating…",
  "auth.continue": "Continue",
  "auth.createFailed": "Could not create account",
  "auth.nextStep":
    "Next you'll register or join an organisation. Your organisation type determines your role and which smart-contract functions you may invoke.",

  // onboarding
  "onb.step": "Step 2 of 2",
  "onb.title": "Where do you sit in the chain, {name}?",
  "onb.intro":
    "Each organisation gets its own ledger identity (MSP). Your organisation's type decides which lots you can create and who you can hand material to.",
  "onb.create": "Register a new organisation",
  "onb.join": "Join an existing one",
  "onb.orgName": "Organisation name",
  "onb.orgNameHelp": "The name of your farm, gin, mill or company, as people know it.",
  "onb.orgNamePh": "e.g. Saurashtra Organic Farms",
  "onb.location": "Location",
  "onb.locationHelp": "The town nearest to you. It is shown on the supply map.",
  "onb.organisation": "Organisation",
  "onb.organisationHelp": "Pick the company you work for. Ask your manager if you are not sure.",
  "onb.submit": "Enter the console",
  "onb.pending": "Enrolling identity…",
  "onb.welcome": "Welcome to the network",

  // new lot page
  "newLot.kicker": "LotContract · createLot · signed as {msp}",
  "newLot.titlePre": "Register a",
  "newLot.titleEm": "new lot",
  "newLot.titlePost": "",
  "newLot.intro":
    "The smart contract checks your role, the ownership and availability of every input, and the mass balance of the transformation before sealing it into a block.",
  "newLot.noTypes": "Your organisation doesn't create lots",
  "newLot.noTypesBody": "{org} receives, certifies or sells material rather than transforming it.",
  "newLot.browse": "Browse lots",

  // new lot form
  "form.step1": "Step 1 · Source material",
  "form.step1Title": "Which lots are being transformed?",
  "form.step1Help": "Tick each lot you are using to make the new material, then type how much of it you are using.",
  "form.available": "available",
  "form.selectLot": "Select {code}",
  "form.noInputs": "You don't hold any active {types}.",
  "form.seedFirst": "Register a seed lot first.",
  "form.acceptFirst": "Accept an incoming handoff first.",
  "form.step2": "Step 2 · ",
  "form.output": "Output identity",
  "form.describe": "Describe the new {type}",
  "form.lotName": "Lot name",
  "form.lotNameHelp": "A short name you will recognise later, such as the field, machine or batch name.",
  "form.quantity": "Quantity",
  "form.quantityHelp":
    "How much new material you made, in {unit}. Weigh or count it. The system checks it is not more than the input can give.",
  "form.season": "Season",
  "form.seasonHelp": "The crop season, e.g. Kharif 2026 (sown in the monsoon) or Rabi 2026 (sown in winter).",
  "form.field": "Field",
  "form.fieldHelp": "Which of your registered fields this seed was sown in.",
  "form.preview": "Transaction preview",
  "form.seedRoot": "Seed lots are the root of the genealogy — no inputs required.",
  "form.harvestNote": "Harvest quantities are screened by the AI layer against field productivity (kg/ha).",
  "form.checkAuth": "Organisation authorised for this lot type",
  "form.checkQty": "Quantity greater than zero",
  "form.checkName": "Name provided",
  "form.checkAttr": "{label} provided",
  "form.checkInput": "At least one input lot selected",
  "form.checkAvailable": "Draws within available quantities",
  "form.checkMass": "Mass balance ≤ {pct}% of input",
  "form.submit": "Sign & submit transaction",
  "form.submitting": "Endorsing & ordering…",
  "form.enforced": "Failing checks are enforced on-chain too — a rejected invocation is logged in the ledger.",
  "form.rejected": "Transaction rejected by smart contract",
  "form.failed": "Could not create lot",
  "form.sealed": "{code} sealed in block #{n}",
  "gauge.expected": "exp {pct}%",
  "gauge.input": "input",
  "gauge.output": "output",
  "gauge.cap": "Hard cap {pct}% — anything above is rejected on-chain.",
  "gauge.help":
    "Output weight divided by input weight. Some weight is always lost (seeds, dust, waste), so the output must be less than a limit. Entries above the limit are rejected.",

  // lot actions
  "act.transform": "Transform → {type}",
  "act.transformHelp": "Use this lot to make the next product in the chain.",
  "act.handoff": "Hand off",
  "act.handoffHelp": "Send this material to the next company in the chain.",
  "act.event": "Record event",
  "act.eventHelp": "Write down something that happened to this lot, such as watering or a quality test.",
  "act.doc": "Attach document",
  "act.docHelp": "Add a photo, certificate, lab report or bill for this lot.",
  "act.certify": "Certify",
  "act.certifyHelp": "As an auditor, confirm this lot meets a standard.",
  "act.issuePassport": "Issue passport",
  "act.updatePassport": "Update passport",
  "act.passportHelp": "Create the QR code page that customers see for this product.",

  "handoff.title": "Hand off {code}",
  "handoff.to": "Receiving organisation",
  "handoff.toHelp": "The next company in the chain that will receive this material. Only companies allowed to receive it are listed.",
  "handoff.available": "{n} {unit} available",
  "handoff.qtyHelp": "How much to send. If you send less than the full amount, the lot is split and the rest stays with you.",
  "handoff.split": "Sending part of the lot splits it — the receiver gets a child lot linked to this one.",
  "handoff.note": "Dispatch note",
  "handoff.noteHelp": "Truck number, invoice or e-way bill number, so the receiver can match the delivery.",
  "handoff.notePh": "Truck / invoice / e-way bill no.",
  "handoff.submit": "Sign & dispatch",
  "handoff.done": "Handoff initiated",

  "event.title": "Record a traceability event",
  "event.type": "Event type",
  "event.typeHelp": "What happened to this lot, such as sowing, watering, fertiliser or a quality test.",
  "event.name": "Title",
  "event.nameHelp": "One short line that says what happened.",
  "event.namePh": "e.g. HVI test — all bales passed",
  "event.notes": "Notes / measurements",
  "event.notesHelp": "Any numbers or observations: readings, machine number, who checked it.",
  "event.notesPh": "Values, observations, instrument IDs…",
  "event.submit": "Sign & record",
  "event.done": "Event recorded",

  "doc.title": "Attach an off-chain document",
  "doc.file": "File",
  "doc.fileHelp": "A photo, certificate, lab report or bill for this lot, from your phone or computer.",
  "doc.kind": "Document type",
  "doc.kindHelp": "Choose what kind of paper this is.",
  "doc.note": "The file stays off-chain. Only its SHA-256 fingerprint is committed to the ledger, so any later edit is detectable.",
  "doc.submit": "Hash & anchor",
  "doc.submitting": "Hashing…",
  "doc.done": "Document hashed & anchored",

  "cert.title": "Certify {code}",
  "cert.standard": "Standard / scheme",
  "cert.standardHelp": "The certificate or rule you checked this lot against, e.g. organic.",
  "cert.standardPh": "e.g. Organic Content Standard — Transaction Certificate",
  "cert.note": "Audit note",
  "cert.noteHelp": "What you checked and what you found.",
  "cert.notePh": "Scope, evidence reviewed, findings…",
  "cert.submit": "Sign certification",
  "cert.submitting": "Signing…",
  "cert.done": "Lot certified",

  // transfers
  "tr.titlePre": "Handoffs at the",
  "tr.titleEm": "factory gate",
  "tr.titlePost": "",
  "tr.intro":
    "Ownership only changes when the receiver signs for the material. Partial shipments automatically split the lot into a linked child lot, so the genealogy never breaks.",
  "tr.waiting": "Waiting for your signature",
  "tr.emptyTitle": "Nothing at the gate",
  "tr.emptyBody": "Incoming shipments from upstream partners will appear here for you to accept or reject.",
  "tr.inTransit": "In transit from you",
  "tr.history": "History",
  "tr.colLot": "Lot",
  "tr.colRoute": "From → To",
  "tr.colQty": "Quantity",
  "tr.colStatus": "Status",
  "tr.colDate": "Dispatched",
  "tr.noHistory": "No completed handoffs yet.",
  "tr.waybill": "Waybill",
  "tr.whole": "whole lot",
  "tr.partial": "partial (split)",
  "tr.status.PENDING": "pending",
  "tr.status.ACCEPTED": "accepted",
  "tr.status.REJECTED": "rejected",
  "tr.status.CANCELLED": "cancelled",
  "tr.accept": "Accept & sign",
  "tr.acceptHelp": "Click when the material has arrived and looks right. It then belongs to you.",
  "tr.reject": "Reject",
  "tr.rejectHelp": "Click if the material did not arrive or is wrong. It goes back to the sender.",
  "tr.recall": "Recall",
  "tr.recallHelp": "Take this shipment back before the receiver accepts it.",
  "tr.received": "Material received — ownership transferred",
  "tr.rejectedDone": "Shipment rejected",
  "tr.cancelled": "Shipment cancelled",

  // passport
  "pp.kicker": "PassportContract · publishPassport · {code}",
  "pp.titleIssue": "Issue the",
  "pp.titleUpdate": "Update the",
  "pp.titleEm": "passport",
  "pp.titlePostIssue": "",
  "pp.titlePostUpdate": "",
  "pp.intro":
    "Choose what the consumer sees. The journey, certifications and sustainability figures are pulled automatically from the verified genealogy and cannot be edited here.",
  "pp.notOwner": "You don't own this batch",
  "pp.notOwnerBody": "Only the current owner can publish its passport.",
  "pp.back": "Back",
  "pp.name": "Product name",
  "pp.nameHelp": "The name customers will see, e.g. The Everyday Indigo Tee.",
  "pp.style": "Style",
  "pp.styleHelp": "Type and fit of the garment, e.g. Crew-neck T-shirt · Regular fit.",
  "pp.sizes": "Sizes",
  "pp.sizesHelp": "The sizes you sell, e.g. S – XL.",
  "pp.colorName": "Colour name",
  "pp.colorNameHelp": "What you call the colour, e.g. Indigo Night.",
  "pp.color": "Colour",
  "pp.colorHelp": "Pick the colour shown at the top of the passport.",
  "pp.story": "Story",
  "pp.storyHelp": "A few lines about where this product came from. Customers read this after scanning the QR code.",
  "pp.care": "Care instructions",
  "pp.carePerLine": "one per line",
  "pp.careHelp": "How to wash and look after the garment. Write one instruction on each line.",
  "pp.eol": "End of life",
  "pp.eolHelp": "What the customer should do when it is worn out: return, recycle or compost.",
  "pp.submit": "Sign & publish passport",
  "pp.publishing": "Publishing…",
  "pp.live": "Passport {id} is live",
  "pp.namePh": "Product name",
  "pp.qrNote": "QR generated on publish",
} as const;

export type MessageKey = keyof typeof en;

const hi: Record<MessageKey, string> = {
  "lang.label": "भाषा",

  "nav.material": "माल",
  "nav.trust": "भरोसा",
  "nav.consumers": "ग्राहक",
  "nav.mandi": "मंडी",
  "onb.restricted": "खेत, जिनिंग इकाई, व्यापारी और मंडी में सीधे नहीं जुड़ सकते।",
  "nav.overview": "सारांश",
  "nav.lots": "लॉट और उनका इतिहास",
  "nav.handoffs": "माल भेजना / लेना",
  "nav.map": "सप्लाई नक्शा",
  "nav.ledger": "बहीखाता (लेजर)",
  "nav.documents": "दस्तावेज़",
  "nav.iot": "सेंसर",
  "nav.insights": "AI जाँच",
  "nav.passports": "उत्पाद पासपोर्ट",
  "nav.network": "नेटवर्क",
  "shell.block": "ब्लॉक #{n}",
  "shell.signOut": "लॉग आउट",
  "shell.openMenu": "मेनू खोलें",
  "shell.closeMenu": "मेनू बंद करें",
  "shell.collapse": "साइडबार छोटा करें",
  "shell.expand": "साइडबार बड़ा करें",

  "common.select": "चुनें…",
  "common.none": "— कोई नहीं —",
  "common.example": "जैसे {x}",
  "common.submitting": "जमा हो रहा है…",
  "common.rejected": "सिस्टम ने यह एंट्री अस्वीकार कर दी",
  "common.failed": "काम पूरा नहीं हुआ",
  "common.sealedIn": "ब्लॉक #{n} में दर्ज हो गया",
  "common.help": "यह क्या है?",
  "unit.kg": "किलो",
  "unit.pcs": "पीस",

  "auth.welcome": "फिर से स्वागत है",
  "auth.signIn": "लॉग इन करें",
  "auth.newHere": "नेटवर्क में नए हैं?",
  "auth.createAccount": "खाता बनाएँ",
  "auth.email": "ईमेल",
  "auth.emailHelp": "वह ईमेल पता जो आपने खाता बनाते समय डाला था।",
  "auth.password": "पासवर्ड",
  "auth.passwordHelp": "आपका गुप्त पासवर्ड। इसे किसी को न बताएँ।",
  "auth.signingIn": "लॉग इन हो रहा है…",
  "auth.signInFailed": "लॉग इन नहीं हो सका",
  "auth.demo": "या डेमो भूमिका चुनें · पासवर्ड",
  "auth.joinKicker": "कॉटन नेटवर्क से जुड़ें",
  "auth.createTitle": "खाता बनाएँ",
  "auth.haveAccount": "पहले से सदस्य हैं?",
  "auth.fullName": "पूरा नाम",
  "auth.fullNameHelp": "आपका नाम, जिससे सप्लाई चेन के लोग आपको जानते हैं।",
  "auth.workEmail": "ईमेल",
  "auth.workEmailHelp": "ऐसा ईमेल पता जिसे आप खोल सकते हैं। इसी से आप लॉग इन करेंगे।",
  "auth.passwordMin": "कम से कम 8 अक्षर",
  "auth.newPasswordHelp": "कम से कम 8 अक्षर या अंकों का पासवर्ड चुनें। इसे कहीं सुरक्षित लिख लें।",
  "auth.creating": "खाता बन रहा है…",
  "auth.continue": "आगे बढ़ें",
  "auth.createFailed": "खाता नहीं बन सका",
  "auth.nextStep": "अगले चरण में आप अपनी संस्था दर्ज करेंगे या किसी संस्था से जुड़ेंगे। संस्था के प्रकार से तय होता है कि आप क्या-क्या कर सकते हैं।",

  "onb.step": "चरण 2 / 2",
  "onb.title": "{name}, आप सप्लाई चेन में कहाँ हैं?",
  "onb.intro": "हर संस्था की अपनी अलग पहचान होती है। संस्था के प्रकार से तय होता है कि आप कौन-सा माल बना सकते हैं और किसे भेज सकते हैं।",
  "onb.create": "नई संस्था दर्ज करें",
  "onb.join": "मौजूदा संस्था से जुड़ें",
  "onb.orgName": "संस्था का नाम",
  "onb.orgNameHelp": "आपके खेत, जिनिंग, मिल या कंपनी का नाम, जिस नाम से लोग उसे जानते हैं।",
  "onb.orgNamePh": "जैसे सौराष्ट्र ऑर्गेनिक फ़ार्म",
  "onb.location": "जगह",
  "onb.locationHelp": "आपके सबसे पास का शहर। यह सप्लाई नक्शे पर दिखेगा।",
  "onb.organisation": "संस्था",
  "onb.organisationHelp": "जिस कंपनी में आप काम करते हैं, उसे चुनें। पक्का न हो तो अपने मैनेजर से पूछें।",
  "onb.submit": "आगे बढ़ें",
  "onb.pending": "पहचान बनाई जा रही है…",
  "onb.welcome": "नेटवर्क में आपका स्वागत है",

  "newLot.kicker": "LotContract · createLot · {msp} के नाम से",
  "newLot.titlePre": "",
  "newLot.titleEm": "नया लॉट",
  "newLot.titlePost": "दर्ज करें",
  "newLot.intro": "जमा करने से पहले सिस्टम जाँचता है कि आप यह माल बना सकते हैं, कच्चा माल आपके पास है, और बना हुआ माल कच्चे माल से ज़्यादा तो नहीं।",
  "newLot.noTypes": "आपकी संस्था लॉट नहीं बनाती",
  "newLot.noTypesBody": "{org} माल लेती, जाँचती या बेचती है, उसे बदलती नहीं।",
  "newLot.browse": "लॉट देखें",

  "form.step1": "चरण 1 · कच्चा माल",
  "form.step1Title": "किस माल से बना रहे हैं?",
  "form.step1Help": "जिस माल से नया माल बना रहे हैं उस पर टिक करें, फिर लिखें कि उसमें से कितना इस्तेमाल किया।",
  "form.available": "उपलब्ध",
  "form.selectLot": "{code} चुनें",
  "form.noInputs": "आपके पास कोई चालू {types} नहीं है।",
  "form.seedFirst": "पहले बीज लॉट दर्ज करें।",
  "form.acceptFirst": "पहले आया हुआ माल स्वीकार करें (“माल भेजना / लेना” पेज पर)।",
  "form.step2": "चरण 2 · ",
  "form.output": "नए माल की पहचान",
  "form.describe": "नए {type} की जानकारी भरें",
  "form.lotName": "लॉट का नाम",
  "form.lotNameHelp": "छोटा-सा नाम जिससे आप बाद में पहचान सकें, जैसे खेत, मशीन या बैच का नाम।",
  "form.quantity": "मात्रा",
  "form.quantityHelp": "कितना नया माल बना, {unit} में। तौलकर या गिनकर लिखें। सिस्टम जाँचता है कि यह कच्चे माल से ज़्यादा न हो।",
  "form.season": "मौसम",
  "form.seasonHelp": "फ़सल का मौसम, जैसे खरीफ़ 2026 (बारिश में बोई) या रबी 2026 (सर्दी में बोई)।",
  "form.field": "खेत",
  "form.fieldHelp": "आपके दर्ज खेतों में से किस खेत में यह बीज बोया गया।",
  "form.preview": "जमा करने से पहले जाँच",
  "form.seedRoot": "बीज लॉट से ही कपास की कहानी शुरू होती है — इसके लिए कच्चा माल नहीं चाहिए।",
  "form.harvestNote": "AI जाँचता है कि फ़सल की मात्रा खेत के आकार (किलो/हेक्टेयर) के हिसाब से सही है।",
  "form.checkAuth": "आपकी संस्था यह माल बना सकती है",
  "form.checkQty": "मात्रा शून्य से ज़्यादा है",
  "form.checkName": "नाम भरा गया",
  "form.checkAttr": "{label} भरा गया",
  "form.checkInput": "कम से कम एक कच्चा माल चुना गया",
  "form.checkAvailable": "उपलब्ध मात्रा से ज़्यादा नहीं लिया",
  "form.checkMass": "वज़न कच्चे माल के {pct}% से ज़्यादा नहीं",
  "form.submit": "जमा करें",
  "form.submitting": "जमा हो रहा है…",
  "form.enforced": "ये जाँचें सिस्टम में भी लागू हैं — गलत एंट्री अस्वीकार होकर बहीखाते में दर्ज होती है।",
  "form.rejected": "सिस्टम ने यह एंट्री अस्वीकार कर दी",
  "form.failed": "लॉट नहीं बन सका",
  "form.sealed": "{code} ब्लॉक #{n} में दर्ज हो गया",
  "gauge.expected": "आम {pct}%",
  "gauge.input": "कच्चा माल",
  "gauge.output": "नया माल",
  "gauge.cap": "सीमा {pct}% — इससे ज़्यादा होने पर एंट्री अस्वीकार होगी।",
  "gauge.help": "नए माल का वज़न ÷ कच्चे माल का वज़न। कुछ वज़न हमेशा कम होता है (बिनौला, धूल, कचरा), इसलिए नया माल एक सीमा से कम होना चाहिए। सीमा से ज़्यादा लिखने पर एंट्री अस्वीकार होगी।",

  "act.transform": "{type} बनाएँ",
  "act.transformHelp": "इस माल से चेन का अगला उत्पाद बनाएँ।",
  "act.handoff": "माल भेजें",
  "act.handoffHelp": "यह माल चेन की अगली कंपनी को भेजें।",
  "act.event": "घटना दर्ज करें",
  "act.eventHelp": "इस माल के साथ जो हुआ वह लिखें, जैसे सिंचाई या गुणवत्ता जाँच।",
  "act.doc": "दस्तावेज़ जोड़ें",
  "act.docHelp": "इस माल की फ़ोटो, प्रमाणपत्र, लैब रिपोर्ट या बिल जोड़ें।",
  "act.certify": "प्रमाणित करें",
  "act.certifyHelp": "ऑडिटर के रूप में पुष्टि करें कि यह माल मानक पर खरा है।",
  "act.issuePassport": "पासपोर्ट जारी करें",
  "act.updatePassport": "पासपोर्ट बदलें",
  "act.passportHelp": "ग्राहकों के लिए QR कोड वाला पेज बनाएँ।",

  "handoff.title": "{code} भेजें",
  "handoff.to": "किसे भेज रहे हैं",
  "handoff.toHelp": "चेन की अगली कंपनी जो यह माल लेगी। सिर्फ़ वही कंपनियाँ दिखती हैं जो यह माल ले सकती हैं।",
  "handoff.available": "{n} {unit} उपलब्ध",
  "handoff.qtyHelp": "कितना भेजना है। पूरा न भेजें तो लॉट बँट जाता है और बाकी माल आपके पास रहता है।",
  "handoff.split": "थोड़ा माल भेजने पर लॉट बँट जाता है — लेने वाले को इससे जुड़ा नया लॉट मिलता है।",
  "handoff.note": "भेजने का नोट",
  "handoff.noteHelp": "ट्रक नंबर, बिल या ई-वे बिल नंबर, ताकि लेने वाला माल का मिलान कर सके।",
  "handoff.notePh": "ट्रक / बिल / ई-वे बिल नंबर",
  "handoff.submit": "माल भेजें",
  "handoff.done": "माल भेज दिया — लेने वाले की मंज़ूरी का इंतज़ार",

  "event.title": "घटना दर्ज करें",
  "event.type": "घटना का प्रकार",
  "event.typeHelp": "इस माल के साथ क्या हुआ, जैसे बुवाई, सिंचाई, खाद या गुणवत्ता जाँच।",
  "event.name": "शीर्षक",
  "event.nameHelp": "एक छोटी लाइन जिसमें लिखा हो कि क्या हुआ।",
  "event.namePh": "जैसे HVI जाँच — सभी गाँठें पास",
  "event.notes": "नोट / माप",
  "event.notesHelp": "कोई भी अंक या बात: रीडिंग, मशीन नंबर, किसने जाँचा।",
  "event.notesPh": "माप, बातें, मशीन नंबर…",
  "event.submit": "दर्ज करें",
  "event.done": "घटना दर्ज हो गई",

  "doc.title": "दस्तावेज़ जोड़ें",
  "doc.file": "फ़ाइल",
  "doc.fileHelp": "इस माल की फ़ोटो, प्रमाणपत्र, लैब रिपोर्ट या बिल — फ़ोन या कंप्यूटर से।",
  "doc.kind": "दस्तावेज़ का प्रकार",
  "doc.kindHelp": "चुनें कि यह किस तरह का कागज़ है।",
  "doc.note": "फ़ाइल अलग रखी जाती है। बहीखाते में सिर्फ़ उसकी डिजिटल छाप (फ़िंगरप्रिंट) दर्ज होती है, ताकि बाद में कोई बदलाव पकड़ा जा सके।",
  "doc.submit": "जमा करें",
  "doc.submitting": "जमा हो रहा है…",
  "doc.done": "दस्तावेज़ जुड़ गया",

  "cert.title": "{code} प्रमाणित करें",
  "cert.standard": "मानक / योजना",
  "cert.standardHelp": "जिस प्रमाणपत्र या नियम पर आपने यह माल जाँचा, जैसे ऑर्गेनिक।",
  "cert.standardPh": "जैसे ऑर्गेनिक कंटेंट स्टैंडर्ड",
  "cert.note": "जाँच का नोट",
  "cert.noteHelp": "आपने क्या जाँचा और क्या पाया।",
  "cert.notePh": "क्या जाँचा, कौन-से कागज़ देखे, क्या मिला…",
  "cert.submit": "प्रमाणित करें",
  "cert.submitting": "जमा हो रहा है…",
  "cert.done": "लॉट प्रमाणित हो गया",

  "tr.titlePre": "",
  "tr.titleEm": "माल भेजना और लेना",
  "tr.titlePost": "",
  "tr.intro": "माल तभी आपका होता है जब आप उसे स्वीकार करते हैं। थोड़ा माल भेजने पर लॉट अपने-आप बँट जाता है, ताकि माल का पूरा इतिहास बना रहे।",
  "tr.waiting": "आपकी मंज़ूरी का इंतज़ार",
  "tr.emptyTitle": "अभी कोई माल नहीं आया",
  "tr.emptyBody": "पिछली कंपनियों से आने वाला माल यहाँ दिखेगा, ताकि आप उसे स्वीकार या अस्वीकार कर सकें।",
  "tr.inTransit": "आपका भेजा माल (रास्ते में)",
  "tr.history": "पुराना रिकॉर्ड",
  "tr.colLot": "लॉट",
  "tr.colRoute": "कहाँ से → कहाँ",
  "tr.colQty": "मात्रा",
  "tr.colStatus": "स्थिति",
  "tr.colDate": "भेजा गया",
  "tr.noHistory": "अभी कोई पूरा लेन-देन नहीं।",
  "tr.waybill": "चालान",
  "tr.whole": "पूरा लॉट",
  "tr.partial": "थोड़ा (बँटा हुआ)",
  "tr.status.PENDING": "बाकी",
  "tr.status.ACCEPTED": "स्वीकार",
  "tr.status.REJECTED": "अस्वीकार",
  "tr.status.CANCELLED": "रद्द",
  "tr.accept": "स्वीकार करें",
  "tr.acceptHelp": "माल पहुँच गया हो और ठीक हो तो दबाएँ। इसके बाद माल आपका हो जाएगा।",
  "tr.reject": "अस्वीकार करें",
  "tr.rejectHelp": "माल नहीं पहुँचा या गलत है तो दबाएँ। माल भेजने वाले के पास वापस चला जाएगा।",
  "tr.recall": "वापस लें",
  "tr.recallHelp": "लेने वाले के स्वीकार करने से पहले यह माल वापस लें।",
  "tr.received": "माल मिल गया — अब यह आपका है",
  "tr.rejectedDone": "माल अस्वीकार किया गया",
  "tr.cancelled": "माल वापस लिया गया",

  "pp.kicker": "PassportContract · publishPassport · {code}",
  "pp.titleIssue": "",
  "pp.titleUpdate": "",
  "pp.titleEm": "पासपोर्ट",
  "pp.titlePostIssue": "जारी करें",
  "pp.titlePostUpdate": "बदलें",
  "pp.intro": "चुनें कि ग्राहक क्या देखेगा। माल का सफ़र, प्रमाणपत्र और पानी-बिजली के आँकड़े अपने-आप रिकॉर्ड से आते हैं और यहाँ बदले नहीं जा सकते।",
  "pp.notOwner": "यह बैच आपका नहीं है",
  "pp.notOwnerBody": "सिर्फ़ मौजूदा मालिक ही इसका पासपोर्ट जारी कर सकता है।",
  "pp.back": "वापस",
  "pp.name": "उत्पाद का नाम",
  "pp.nameHelp": "वह नाम जो ग्राहक देखेंगे, जैसे एवरीडे इंडिगो टी-शर्ट।",
  "pp.style": "स्टाइल",
  "pp.styleHelp": "कपड़े का प्रकार और फ़िटिंग, जैसे गोल गले की टी-शर्ट।",
  "pp.sizes": "साइज़",
  "pp.sizesHelp": "आप कौन-से साइज़ बेचते हैं, जैसे S – XL।",
  "pp.colorName": "रंग का नाम",
  "pp.colorNameHelp": "रंग को आप क्या कहते हैं, जैसे इंडिगो नाइट।",
  "pp.color": "रंग",
  "pp.colorHelp": "पासपोर्ट के ऊपर दिखने वाला रंग चुनें।",
  "pp.story": "कहानी",
  "pp.storyHelp": "यह उत्पाद कहाँ से आया, इसके बारे में कुछ लाइनें। QR कोड स्कैन करने पर ग्राहक यह पढ़ते हैं।",
  "pp.care": "धुलाई और देखभाल",
  "pp.carePerLine": "हर लाइन में एक",
  "pp.careHelp": "कपड़ा कैसे धोएँ और रखें। हर निर्देश अलग लाइन में लिखें।",
  "pp.eol": "पुराना होने पर",
  "pp.eolHelp": "कपड़ा पुराना होने पर ग्राहक क्या करे: वापस करे, रीसायकल करे या खाद बनाए।",
  "pp.submit": "पासपोर्ट जारी करें",
  "pp.publishing": "जारी हो रहा है…",
  "pp.live": "पासपोर्ट {id} लाइव है",
  "pp.namePh": "उत्पाद का नाम",
  "pp.qrNote": "जारी करने पर QR कोड बनेगा",
};

const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, hi };

export type Vars = Record<string, string | number>;
export type TFunc = (key: MessageKey, vars?: Vars) => string;

export function makeT(locale: Locale): TFunc {
  const dict = MESSAGES[locale];
  return (key, vars) => {
    const s = dict[key] ?? en[key] ?? key;
    return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s;
  };
}

// ── Domain vocabulary ──────────────────────────────────────────────────────

type Pair = { en: string; hi: string };

const LOT_TEXT: Record<LotType, { label: Pair; plural: Pair; help: Pair }> = {
  SEED_LOT: {
    label: { en: "Seed Lot", hi: "बीज लॉट" },
    plural: { en: "Seed lots", hi: "बीज लॉट" },
    help: { en: "Cotton seed you bought and sowed. This is where the cotton's story starts.", hi: "कपास का बीज जो आपने खरीदा और बोया। यहीं से कपास की कहानी शुरू होती है।" },
  },
  HARVEST_LOT: {
    label: { en: "Harvest Lot", hi: "फ़सल लॉट" },
    plural: { en: "Harvest lots", hi: "फ़सल लॉट" },
    help: { en: "Raw cotton (kapas) picked from the field, grown from a seed lot.", hi: "खेत से तोड़ा गया कच्चा कपास, जो बीज लॉट से उगा।" },
  },
  LINT: {
    label: { en: "Loose lint", hi: "खुली रुई" }, plural: { en: "Lint lots", hi: "रुई के लॉट" },
    help: { en: "Ginned lint ready to press.", hi: "गाँठ बनाने के लिए तैयार रुई।" },
  },
  COTTONSEED: {
    label: { en: "Cottonseed", hi: "बिनौला" }, plural: { en: "Cottonseed lots", hi: "बिनौले के लॉट" },
    help: { en: "Cottonseed separated during ginning.", hi: "जिनिंग से निकला बिनौला।" },
  },
  BALE: {
    label: { en: "Cotton Bale", hi: "कपास की गाँठ" },
    plural: { en: "Bales", hi: "गाँठें" },
    help: { en: "Pressed bales of clean cotton fibre (lint) after ginning removes the seeds.", hi: "जिनिंग में बिनौला निकालकर साफ़ रुई को दबाकर बनाई गई गाँठें।" },
  },
  FIBRE_LOT: {
    label: { en: "Fibre Lot", hi: "रुई लॉट" },
    plural: { en: "Fibre lots", hi: "रुई लॉट" },
    help: { en: "Bales opened, cleaned and mixed, ready for spinning.", hi: "गाँठें खोलकर, साफ़ करके और मिलाकर तैयार की गई रुई, कताई के लिए।" },
  },
  YARN_LOT: {
    label: { en: "Yarn Lot", hi: "धागा लॉट" },
    plural: { en: "Yarn lots", hi: "धागा लॉट" },
    help: { en: "Thread (yarn) spun from the cleaned fibre.", hi: "साफ़ रुई से काता गया धागा।" },
  },
  FABRIC_ROLL: {
    label: { en: "Fabric Roll", hi: "कपड़े का रोल" },
    plural: { en: "Fabric rolls", hi: "कपड़े के रोल" },
    help: { en: "Cloth knitted or woven from yarn.", hi: "धागे से बुना या निट किया गया कपड़ा।" },
  },
  DYED_FABRIC: {
    label: { en: "Dyed Fabric", hi: "रंगा हुआ कपड़ा" },
    plural: { en: "Dyed fabric", hi: "रंगा हुआ कपड़ा" },
    help: { en: "Cloth after colouring and finishing.", hi: "रंगाई और फ़िनिशिंग के बाद का कपड़ा।" },
  },
  GARMENT_BATCH: {
    label: { en: "Garment Batch", hi: "कपड़ों का बैच" },
    plural: { en: "Garment batches", hi: "कपड़ों के बैच" },
    help: { en: "Finished clothes, cut and sewn from fabric, counted in pieces.", hi: "कपड़े से काटकर सिले गए तैयार कपड़े, पीस में गिने जाते हैं।" },
  },
};

export const lotLabel = (t: string, l: Locale) => LOT_TEXT[t as LotType]?.label[l] ?? t;
export const lotPlural = (t: string, l: Locale) => LOT_TEXT[t as LotType]?.plural[l] ?? t;
export const lotHelp = (t: string, l: Locale) => LOT_TEXT[t as LotType]?.help[l] ?? "";

const ORG_TEXT: Record<OrgType, { label: Pair; blurb: Pair }> = {
  FARM: { label: { en: "Cotton Farm", hi: "कपास का खेत" }, blurb: { en: "Registers seed, fields & harvests", hi: "बीज, खेत और फ़सल दर्ज करता है" } },
  GIN: { label: { en: "Ginning Unit", hi: "जिनिंग यूनिट" }, blurb: { en: "Separates lint & presses bales", hi: "रुई अलग करके गाँठें बनाता है" } },
  SPINNING_MILL: { label: { en: "Spinning Mill", hi: "कताई मिल" }, blurb: { en: "Blends fibre & spins yarn", hi: "रुई मिलाकर धागा कातती है" } },
  WEAVING_UNIT: { label: { en: "Weaving / Knitting", hi: "बुनाई / निटिंग" }, blurb: { en: "Turns yarn into fabric rolls", hi: "धागे से कपड़े के रोल बनाता है" } },
  DYEING_UNIT: { label: { en: "Dyeing & Finishing", hi: "रंगाई और फ़िनिशिंग" }, blurb: { en: "Colours & finishes fabric", hi: "कपड़े को रंगता और तैयार करता है" } },
  GARMENT_FACTORY: { label: { en: "Garment Factory", hi: "गारमेंट फ़ैक्ट्री" }, blurb: { en: "Cuts, sews & inspects garments", hi: "कपड़े काटती, सिलती और जाँचती है" } },
  BRAND: { label: { en: "Brand / Retailer", hi: "ब्रांड / दुकान" }, blurb: { en: "Publishes product passports", hi: "उत्पाद पासपोर्ट जारी करता है" } },
  MANDI: { label: { en: "Agricultural Mandi", hi: "कृषि उपज मंडी" }, blurb: { en: "Checks arrivals and verifies licences", hi: "आवक और लाइसेंस की जाँच करती है" } },
  TRADER: { label: { en: "Cotton Trader", hi: "कपास व्यापारी" }, blurb: { en: "Registers trading licences with mandis", hi: "मंडियों में व्यापार लाइसेंस दर्ज करता है" } },
  AUDITOR: { label: { en: "Auditor / Certifier", hi: "ऑडिटर / प्रमाणक" }, blurb: { en: "Verifies, certifies & reviews", hi: "जाँचता और प्रमाणित करता है" } },
};

export const orgLabel = (t: string, l: Locale) => ORG_TEXT[t as OrgType]?.label[l] ?? t;
export const orgBlurb = (t: string, l: Locale) => ORG_TEXT[t as OrgType]?.blurb[l] ?? "";

const ROLE_TEXT: Record<Role, Pair> = {
  WORKER: { en: "Worker", hi: "श्रमिक" },
  FARMER: { en: "Farmer", hi: "किसान" },
  MANDI: { en: "Mandi officer", hi: "मंडी अधिकारी" },
  TRADER: { en: "Trader", hi: "व्यापारी" },
  GINNER: { en: "Ginner", hi: "जिनर" },
  SPINNER: { en: "Spinner", hi: "कताई वाला" },
  WEAVER: { en: "Weaver", hi: "बुनकर" },
  DYER: { en: "Dyer", hi: "रंगरेज़" },
  MANUFACTURER: { en: "Manufacturer", hi: "निर्माता" },
  BRAND: { en: "Brand Manager", hi: "ब्रांड मैनेजर" },
  AUDITOR: { en: "Auditor", hi: "ऑडिटर" },
  ADMIN: { en: "Network Admin", hi: "नेटवर्क एडमिन" },
  PENDING: { en: "Pending", hi: "बाकी" },
};

export const roleLabel = (r: string, l: Locale) => ROLE_TEXT[r as Role]?.[l] ?? r;

const EVENT_TEXT: Record<string, Pair> = {
  SOWING: { en: "Sowing", hi: "बुवाई" },
  IRRIGATION: { en: "Irrigation", hi: "सिंचाई" },
  FERTILISER: { en: "Fertiliser applied", hi: "खाद डाली" },
  QUALITY_TEST: { en: "Quality test", hi: "गुणवत्ता जाँच" },
  OBSERVATION: { en: "Observation", hi: "कोई बात दर्ज करना" },
};

export const eventLabel = (e: string, l: Locale, fallback?: string) => EVENT_TEXT[e]?.[l] ?? fallback ?? e;

const DOC_TEXT: Record<string, Pair> = {
  CERTIFICATE: { en: "certificate", hi: "प्रमाणपत्र" },
  LAB_REPORT: { en: "lab report", hi: "लैब रिपोर्ट" },
  INSPECTION: { en: "inspection", hi: "निरीक्षण रिपोर्ट" },
  PHOTO: { en: "photo", hi: "फ़ोटो" },
  INVOICE: { en: "invoice", hi: "बिल" },
  OTHER: { en: "other", hi: "अन्य" },
};

export const docKindLabel = (k: string, l: Locale) => DOC_TEXT[k]?.[l] ?? k;

/** Display text for select options; the stored value stays in English. */
const OPTION_HI: Record<string, string> = {
  "Dry-sown": "सूखा कपास",
  Irrigated: "सिंचित कपास (पीवत)",
  "Hand-picked": "हाथ से तोड़ा",
  "Machine-picked": "मशीन से तोड़ा",
  "Ring (combed)": "रिंग (कोम्ब्ड)",
  "Ring (carded)": "रिंग (कार्डेड)",
  Compact: "कॉम्पैक्ट",
  "Open-end": "ओपन-एंड",
  "Single Jersey": "सिंगल जर्सी",
  Rib: "रिब",
  Interlock: "इंटरलॉक",
  "Plain weave": "सादी बुनाई",
  Twill: "ट्विल",
  Reactive: "रिएक्टिव रंग",
  Vat: "वैट रंग",
  "Natural (indigo)": "प्राकृतिक (नील)",
  "Natural (madder)": "प्राकृतिक (मजीठ)",
  Pigment: "पिगमेंट",
  "Grade 3": "ग्रेड 3",
  "Grade 4": "ग्रेड 4",
  "Grade 4-5": "ग्रेड 4-5",
  "Grade 5": "ग्रेड 5",
};

export const optionLabel = (o: string, l: Locale) => (l === "hi" ? OPTION_HI[o] ?? o : o);

const UNIT_HI: Record<string, string> = { kg: "किलो", pcs: "पीस", L: "लीटर", m: "मीटर", cm: "सेमी", mm: "मिमी", kWh: "यूनिट (kWh)" };

export const unitLabel = (u: string | undefined, l: Locale) => (u && l === "hi" ? UNIT_HI[u] ?? u : u);

/** Domain placeholders are written "e.g. …"; keep the example, translate the prefix. */
export const placeholderText = (p: string | undefined, l: Locale) => (p && l === "hi" ? p.replace(/^e\.g\. /, "जैसे ") : p);

/** Label + plain-language help for each lot attribute, keyed by FieldDef.key. */
const FIELD_TEXT: Record<string, { label?: Pair; help: Pair }> = {
  variety: {
    label: { en: "Variety", hi: "किस्म" },
    help: { en: "The name of the cotton seed variety printed on the seed packet, e.g. Shankar-6.", hi: "बीज के पैकेट पर छपा कपास की किस्म का नाम, जैसे शंकर-6।" },
  },
  supplier: {
    label: { en: "Seed supplier", hi: "बीज विक्रेता" },
    help: { en: "The company or shop you bought the seed from.", hi: "जिस कंपनी या दुकान से बीज खरीदा।" },
  },
  germination: {
    label: { en: "Germination rate", hi: "अंकुरण दर" },
    help: { en: "Out of 100 seeds, how many sprout. Usually printed on the packet (e.g. 75%).", hi: "100 बीजों में से कितने उगते हैं। अक्सर पैकेट पर छपा होता है (जैसे 75%)।" },
  },
  organic: {
    label: { en: "Organic seed", hi: "ऑर्गेनिक बीज" },
    help: { en: "Tick if the seed is certified organic (no chemical treatment).", hi: "अगर बीज प्रमाणित ऑर्गेनिक है (कोई केमिकल नहीं) तो टिक करें।" },
  },
  sowingMethod: {
    label: { en: "Sowing type", hi: "बुवाई का प्रकार" },
    help: { en: "Choose dry-sown or irrigated cotton.", hi: "सूखा या सिंचित कपास चुनें।" },
  },
  sowingDate: {
    label: { en: "Sowing date", hi: "बुवाई की तारीख" },
    help: { en: "The day you sowed the seed in the field.", hi: "जिस दिन खेत में बीज बोया।" },
  },
  harvestDate: {
    label: { en: "Harvest date", hi: "तुड़ाई की तारीख" },
    help: { en: "The day this cotton was picked from the field.", hi: "जिस दिन यह कपास खेत से तोड़ा गया।" },
  },
  picking: {
    label: { en: "Picking method", hi: "तुड़ाई का तरीका" },
    help: { en: "Was the cotton picked by hand or by machine?", hi: "कपास हाथ से तोड़ा गया या मशीन से?" },
  },
  moisture: {
    label: { en: "Moisture", hi: "नमी" },
    help: { en: "How much water is in the cotton, in percent. Measure with a moisture meter; below 8–10% is good.", hi: "कपास में कितना पानी है, प्रतिशत में। नमी मीटर से नापें; 8–10% से कम अच्छा है।" },
  },
  trash: {
    label: { en: "Trash content", hi: "कचरा" },
    help: { en: "Leaves, sticks and dust mixed in the cotton, in percent. Lower is better.", hi: "कपास में मिली पत्ती, डंठल और धूल, प्रतिशत में। जितना कम उतना अच्छा।" },
  },
  grade: {
    label: { en: "Grade", hi: "ग्रेड" },
    help: { en: "The trade grade or variety name of the lint in these bales.", hi: "इन गाँठों की रुई का व्यापारिक ग्रेड या किस्म।" },
  },
  staple: {
    label: { en: "Staple length", hi: "रेशे की लंबाई" },
    help: { en: "Average length of the cotton fibre in millimetres, from the lab (HVI) test. Longer is finer.", hi: "रुई के रेशे की औसत लंबाई, मिलीमीटर में, लैब (HVI) जाँच से। लंबा रेशा अच्छा माना जाता है।" },
  },
  micronaire: {
    label: { en: "Micronaire", hi: "माइक्रोनेयर" },
    help: { en: "Fineness and maturity of the fibre from the lab test. 3.5 to 4.9 is normal.", hi: "लैब जाँच से रेशे की बारीकी और पकाव। 3.5 से 4.9 सामान्य है।" },
  },
  strength: {
    label: { en: "Strength", hi: "मज़बूती" },
    help: { en: "How strong the fibre is (g/tex) from the lab test. Higher is stronger.", hi: "लैब जाँच से रेशे की मज़बूती (g/tex)। ज़्यादा मतलब मज़बूत।" },
  },
  baleCount: {
    label: { en: "Number of bales", hi: "गाँठों की संख्या" },
    help: { en: "How many bales were pressed in this lot.", hi: "इस लॉट में कितनी गाँठें दबाई गईं।" },
  },
  mixing: {
    label: { en: "Mixing / blend recipe", hi: "मिक्सिंग / मिश्रण" },
    help: { en: "Which cottons were mixed and in what share, e.g. 100% S-6.", hi: "कौन-कौन सी रुई किस हिस्से में मिलाई गई, जैसे 100% S-6।" },
  },
  blowroom: {
    label: { en: "Blowroom line", hi: "ब्लोरूम लाइन" },
    help: { en: "The cleaning line or machine the fibre went through.", hi: "रुई जिस सफ़ाई लाइन या मशीन से गुज़री।" },
  },
  cleaning: {
    label: { en: "Cleaning efficiency", hi: "सफ़ाई क्षमता" },
    help: { en: "Percent of trash removed during cleaning.", hi: "सफ़ाई में कितने प्रतिशत कचरा निकला।" },
  },
  count: {
    label: { en: "Yarn count", hi: "धागे का काउंट" },
    help: { en: "Thickness of the yarn. A bigger number (e.g. 40s) means a finer, thinner thread.", hi: "धागे की मोटाई। बड़ा नंबर (जैसे 40s) मतलब पतला, बारीक धागा।" },
  },
  method: {
    label: { en: "Spinning method", hi: "कताई का तरीका" },
    help: { en: "The kind of spinning machine used to make the yarn.", hi: "धागा बनाने में किस तरह की कताई मशीन लगी।" },
  },
  tpi: {
    label: { en: "Twist", hi: "ऐंठन (ट्विस्ट)" },
    help: { en: "Twists per inch in the yarn. More twist makes a stronger, harder yarn.", hi: "धागे में प्रति इंच कितने बल हैं। ज़्यादा बल से धागा मज़बूत और सख़्त होता है।" },
  },
  csp: {
    label: { en: "CSP", hi: "CSP (धागे की मज़बूती)" },
    help: { en: "Count Strength Product — a lab number for yarn strength. Higher is better.", hi: "काउंट स्ट्रेंथ प्रोडक्ट — धागे की मज़बूती का लैब नंबर। ज़्यादा बेहतर।" },
  },
  machine: {
    label: { en: "Machine", hi: "मशीन" },
    help: { en: "The machine name or number that made this lot.", hi: "जिस मशीन ने यह लॉट बनाया, उसका नाम या नंबर।" },
  },
  construction: {
    label: { en: "Construction", hi: "बुनाई का प्रकार" },
    help: { en: "How the cloth is knitted or woven, e.g. Single Jersey for T-shirts.", hi: "कपड़ा कैसे बुना या निट किया गया, जैसे टी-शर्ट के लिए सिंगल जर्सी।" },
  },
  gsm: {
    label: { en: "GSM", hi: "GSM (कपड़े का वज़न)" },
    help: { en: "Weight of one square metre of cloth in grams. Higher means thicker cloth.", hi: "एक वर्ग मीटर कपड़े का वज़न ग्राम में। ज़्यादा मतलब मोटा कपड़ा।" },
  },
  width: {
    label: { en: "Width", hi: "चौड़ाई" },
    help: { en: "Width of the fabric roll in centimetres.", hi: "कपड़े के रोल की चौड़ाई, सेंटीमीटर में।" },
  },
  length: {
    label: { en: "Length", hi: "लंबाई" },
    help: { en: "Total length of fabric in the roll, in metres.", hi: "रोल में कुल कपड़े की लंबाई, मीटर में।" },
  },
  dyeClass: {
    label: { en: "Dye class", hi: "रंग का प्रकार" },
    help: { en: "The kind of dye used, e.g. Reactive (chemical) or natural indigo.", hi: "किस तरह का रंग लगाया, जैसे रिएक्टिव (केमिकल) या प्राकृतिक नील।" },
  },
  shade: {
    label: { en: "Shade name", hi: "शेड का नाम" },
    help: { en: "The name of the colour, e.g. Indigo Night.", hi: "रंग का नाम, जैसे इंडिगो नाइट।" },
  },
  shadeHex: {
    label: { en: "Shade colour", hi: "शेड का रंग" },
    help: { en: "Pick the colour that looks closest to the dyed cloth.", hi: "रंगे कपड़े से सबसे मिलता-जुलता रंग चुनें।" },
  },
  waterL: {
    label: { en: "Water used", hi: "इस्तेमाल हुआ पानी" },
    help: { en: "Total litres of water used to dye this lot. Read it from the water meter.", hi: "इस लॉट की रंगाई में कुल कितने लीटर पानी लगा। पानी मीटर से पढ़ें।" },
  },
  energyKwh: {
    label: { en: "Energy used", hi: "इस्तेमाल हुई बिजली" },
    help: { en: "Electricity used for this lot in units (kWh). Read it from the electricity meter.", hi: "इस लॉट में कितनी बिजली लगी, यूनिट (kWh) में। बिजली मीटर से पढ़ें।" },
  },
  fastness: {
    label: { en: "Colour fastness", hi: "रंग पक्कापन" },
    help: { en: "How well the colour stays after washing, from the lab test. Grade 5 is best.", hi: "धोने के बाद रंग कितना टिकता है, लैब जाँच से। ग्रेड 5 सबसे अच्छा।" },
  },
  style: {
    label: { en: "Style", hi: "स्टाइल" },
    help: { en: "What garment was made, e.g. Crew-neck T-shirt.", hi: "कौन-सा कपड़ा बना, जैसे गोल गले की टी-शर्ट।" },
  },
  sizes: {
    label: { en: "Size run", hi: "साइज़" },
    help: { en: "The sizes made in this batch, e.g. S, M, L, XL.", hi: "इस बैच में कौन-से साइज़ बने, जैसे S, M, L, XL।" },
  },
  weightPerPiece: {
    label: { en: "Weight per piece", hi: "एक पीस का वज़न" },
    help: { en: "Weight of one garment in kg (a T-shirt is about 0.18 kg). Used to check fabric used vs pieces made.", hi: "एक कपड़े का वज़न किलो में (टी-शर्ट लगभग 0.18 किलो)। इससे जाँचा जाता है कि कपड़े के हिसाब से पीस सही हैं।" },
  },
  qcPass: {
    label: { en: "QC pass rate", hi: "QC पास दर" },
    help: { en: "Out of 100 pieces checked, how many passed quality check.", hi: "जाँचे गए 100 पीस में से कितने गुणवत्ता जाँच में पास हुए।" },
  },
  stitching: {
    label: { en: "Stitching", hi: "सिलाई" },
    help: { en: "Type of stitching used, e.g. twin-needle hem.", hi: "किस तरह की सिलाई हुई, जैसे डबल-सुई हेम।" },
  },
};

export function fieldText(key: string, fallbackLabel: string, l: Locale) {
  const f = FIELD_TEXT[key];
  return { label: f?.label?.[l] ?? fallbackLabel, help: f?.help[l] ?? "" };
}
