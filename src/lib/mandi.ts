import { auctionErrors } from "./auction-errors";

// Licence dates are inclusive calendar dates in India, independent of the server zone.
export function marketDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

export function licenceState(row: { status: string; validUntil: Date }, today = marketDate()) {
  return ["PENDING", "VERIFIED"].includes(row.status) && row.validUntil.toISOString().slice(0, 10) < today
    ? "EXPIRED" : row.status;
}

// Keep the audit log in its original language and translate only the form response.
const hindiErrors: Record<string, string> = {
  ...auctionErrors,
  "Only admins can set cash limits": "केवल प्रशासक नकद सीमा तय कर सकते हैं।",
  "No active award for this settlement": "इस बिक्री की कोई सक्रिय स्वीकृत बोली नहीं है।",
  "Only the winning trader can record the weight": "केवल विजेता व्यापारी तौल दर्ज कर सकते हैं।",
  "This award has already been weighed": "इस बिक्री की तौल पहले ही दर्ज है।",
  "Enter a positive weight accurate to one gram": "एक ग्राम तक की सटीकता से शून्य से अधिक वज़न लिखें।",
  "Actual weight exceeds harvest remaining after other arrivals": "अन्य आवक घटाने के बाद बची फसल से वास्तविक वज़न अधिक है।",
  "Purchase must be at least one paisa": "खरीद कम से कम एक पैसे की होनी चाहिए।",
  "Weigh the harvest first": "पहले तौल दर्ज करें।",
  "Only this mandi can review a late payment": "केवल संबंधित मंडी ही देरी की समीक्षा कर सकती है।",
  "Only unreviewed late receipts can be assessed": "केवल विलंबित और लंबित समीक्षा वाली रसीदों पर निर्णय लिया जा सकता है।",
  "Payment is already confirmed": "भुगतान की पुष्टि पहले ही हो चुकी है।",
  "Only the winning trader can report payment": "केवल विजेता व्यापारी भुगतान दर्ज कर सकते हैं।",
  "Payment record changed. Refresh and check the latest entry": "भुगतान का रिकॉर्ड बदल गया है। पृष्ठ फिर खोलकर नवीनतम विवरण देखें।",
  "Cash exceeds the purchase limit. Use a bank transfer": "राशि नकद सीमा से अधिक है। बैंक से भुगतान करें।",
  "Enter a valid transfer reference": "सही बैंक संदर्भ नंबर लिखें।",
  "This transfer reference has already been recorded": "यह बैंक संदर्भ पहले ही दर्ज है।",
  "Only the selling farmer can confirm or dispute payment": "केवल विक्रेता किसान ही भुगतान की पुष्टि कर सकते हैं या आपत्ति दर्ज कर सकते हैं।",
  "Receipt time must be between weighing and now": "प्राप्ति का समय तौल से लेकर अभी तक के बीच होना चाहिए।",
  "Only a network administrator can approve a mandi": "केवल नेटवर्क प्रशासक ही मंडी को स्वीकृति दे सकते हैं।",
  "This mandi is not awaiting approval": "इस मंडी की स्वीकृति लंबित नहीं है।",
  "This licence type is not available to your organisation": "आपकी संस्था इस प्रकार का लाइसेंस दर्ज नहीं कर सकती।",
  "The licence has expired": "लाइसेंस की वैधता समाप्त हो चुकी है।",
  "You already have a pending or verified licence of this type here": "इस मंडी में आपका इस प्रकार का लाइसेंस पहले से लंबित या सत्यापित है।",
  "Only the issuing mandi can review licences": "केवल लाइसेंस जारी करने वाली मंडी ही इसकी जाँच कर सकती है।",
  "This licence cannot be reviewed": "इस लाइसेंस की अभी जाँच नहीं की जा सकती।",
  "This licence number is already verified at this mandi": "यह लाइसेंस नंबर इस मंडी में पहले ही सत्यापित हो चुका है।",
  "Give a reason for this decision": "इस निर्णय का कारण लिखें।",
  "Unknown arrival": "आवक का रिकॉर्ड नहीं मिला।",
  "Harvest is no longer available": "यह फसल अब उपलब्ध नहीं है।",
  "Open arrivals exceed the available harvest weight": "चालू आवक का कुल वज़न उपलब्ध फसल से अधिक है।",
  "Only farms can register arrivals": "केवल किसान ही आवक दर्ज कर सकते हैं।",
  "You cannot update this arrival": "आप इस आवक को बदल नहीं सकते।",
  "This arrival has already changed": "इस आवक की स्थिति पहले ही बदल चुकी है।",
};

const inputHints: Record<string, string> = {
  weight: "सही वज़न दर्ज करें।",
  policyRef: "नकद सीमा का संदर्भ लिखें।",
  limit: "नकद सीमा रुपये में लिखें।",
  credited: "राशि मिलने की सही तारीख और समय लिखें।",
  amount: "जुर्माना रुपये में लिखें।",
  bankRef: "सही बैंक संदर्भ नंबर लिखें।",
  price: "प्रति क्विंटल बोली रुपये में लिखें। दो दशमलव अंक तक मान्य हैं।",
  moisture: "नमी का प्रतिशत 0 से 100 के बीच लिखें।",
  note: "कारण या टिप्पणी 2 से 240 अक्षरों में लिखें।",
  msp: "सही न्यूनतम समर्थन मूल्य लिखें।",
  premium: "गुणवत्ता का अतिरिक्त मूल्य लिखें।",
  tax: "मंडी कर का प्रतिशत 0 से 100 के बीच लिखें।",
  reference: "दर का संदर्भ और फसल का मौसम लिखें।",
  email: "सदस्य का सही ईमेल लिखें।",
  number: "लाइसेंस नंबर में 2 से 50 अंग्रेज़ी अक्षर या अंक लिखें। बिंदु, स्लैश, हाइफ़न और अंडरस्कोर भी मान्य हैं।",
  validUntil: "लाइसेंस की सही वैधता तिथि चुनें।",
  vehicle: "वाहन का विवरण 2 से 100 अक्षरों में लिखें।",
  estimatedKg: "वज़न किलो में शून्य से अधिक और अधिकतम तीन दशमलव अंकों में लिखें।",
  mandiId: "स्वीकृत मंडी चुनें।",
  lotId: "फसल का लॉट चुनें।",
  reason: "कारण 200 अक्षरों तक लिखें।",
};

export function mandiErrorHindi(message: string) {
  const field = message.split(":", 1)[0];
  return hindiErrors[message] ?? inputHints[field] ?? "रिकॉर्ड सहेजा नहीं जा सका। विवरण जाँचकर दोबारा प्रयास करें।";
}
