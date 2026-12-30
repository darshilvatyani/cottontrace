// Shared by the sign-in shortcuts and the demo database setup.
export const MARKET_DEMOS = [
  { email: "mandi@cottontrace.dev", role: "MANDI", type: "MANDI", org: "Badnawar Mandi", code: "DEMO-MANDI", msp: "DemoBadnawarMandiMSP" },
  { email: "trader@cottontrace.dev", role: "TRADER", type: "TRADER", org: "Malwa Cotton Traders", code: "DEMO-TRADE", msp: "DemoMalwaTraderMSP" },
  { email: "trader2@cottontrace.dev", role: "TRADER", type: "TRADER", org: "Dhar Cotton Traders", code: "DEMO-TRADE2", msp: "DemoDharTraderMSP" },
] as const;
