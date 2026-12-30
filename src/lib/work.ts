export const workOrgs = ["FARM", "GIN", "TRADER", "SPINNING_MILL", "WEAVING_UNIT", "DYEING_UNIT", "GARMENT_FACTORY", "BRAND"];
type Task = {
  en: string; hi: string;
  options?: Record<string, string>;
  units?: string[];
  detail?: [string, string];
};

export const tasks: Record<string, Task> = {
  FIELD_PREP: { en: "Field preparation", hi: "खेत की तैयारी", options: { Clearing: "सफाई", Levelling: "समतलीकरण", "Bed preparation": "क्यारी बनाना" } },
  PLOUGHING: { en: "Ploughing", hi: "हकाई-जुताई", options: { Manual: "हाथ से", "Animal drawn": "पशु से", Tractor: "ट्रैक्टर" } },
  SOWING: { en: "Sowing", hi: "बुवाई", options: { "Dry-sown": "सूखा कपास", Irrigated: "सिंचित कपास (पीवत)" } },
  GERMINATION: { en: "Germination", hi: "अंकुरण", units: ["%"] },
  IRRIGATION: { en: "Irrigation", hi: "सिंचाई", options: { Drip: "ड्रिप", Sprinkler: "फव्वारा", Flood: "सतही", Other: "अन्य" }, units: ["L"] },
  FERTILISER: { en: "Fertiliser", hi: "खाद और उर्वरक", detail: ["Product or manure", "खाद का नाम"], units: ["kg", "g", "L", "ml"] },
  WEEDING: { en: "Weeding", hi: "निराई-गुड़ाई", options: { Manual: "हाथ से", Mechanical: "यंत्र से" } },
  PEST: { en: "Pest observation", hi: "कीट की पहचान", detail: ["Pest observed", "कीट का नाम"] },
  PESTICIDE: { en: "Pesticide application", hi: "कीटनाशक का प्रयोग", detail: ["Product name", "कीटनाशक का नाम"], units: ["ml", "L", "g", "kg"] },
  FLOWERING: { en: "Flowering", hi: "फूल आना" },
  BOLL_FORMATION: { en: "Boll formation", hi: "डोडे बनना" },
  BOLL_OPENING: { en: "Boll opening", hi: "डोडे खुलना" },
  PICKING: { en: "Cotton picking", hi: "कपास की तुड़ाई", options: { "Hand-picked": "हाथ से", "Machine-picked": "मशीन से" }, units: ["kg"] },
  SORTING: { en: "Sorting and grading", hi: "छँटाई और ग्रेडिंग" },
  GIN_WORK: { en: "Ginning assistance", hi: "जिनिंग में सहायता" },
  PRESS_WORK: { en: "Bale pressing assistance", hi: "गाँठ बनाने में सहायता" },
  HANDLING: { en: "Loading and handling", hi: "माल चढ़ाना और उतारना" },
  PROCESS_WORK: { en: "Production work", hi: "उत्पादन कार्य", detail: ["Task performed", "किया गया काम"] },
  INSPECTION: { en: "Inspection", hi: "निरीक्षण" },
  PACKING: { en: "Packing", hi: "पैकिंग" },
};

export function tasksFor(org: string, type: string) {
  if (org === "FARM") return type === "SEED_LOT"
    ? ["FIELD_PREP", "PLOUGHING", "SOWING", "GERMINATION", "IRRIGATION", "FERTILISER", "WEEDING", "PEST",
      "PESTICIDE", "FLOWERING", "BOLL_FORMATION", "BOLL_OPENING", "PICKING"]
    : ["PICKING", "SORTING", "HANDLING"];
  if (org === "GIN") return [...(type === "HARVEST_LOT" ? ["GIN_WORK"] : type === "LINT" || type === "BALE" ? ["PRESS_WORK"] : []), "SORTING", "HANDLING", "INSPECTION"];
  if (org === "TRADER") return ["HANDLING", "SORTING", "INSPECTION"];
  return ["PROCESS_WORK", "INSPECTION", "PACKING", "HANDLING"];
}

export type WorkLot = { id: string; code: string; type: string; name: string; field: string; sowing: string; method: string };
export type Person = { id: string; name: string; job: string; active: boolean; linked: boolean; assigned: string[] };
