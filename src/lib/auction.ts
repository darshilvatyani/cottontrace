import { licenceState } from "./mandi";

export type Rate = { mspPaise: number; premiumPaise: number; taxBps: number };
export function floorPrice(rate: Rate, grade: string) {
  return rate.mspPaise + (grade === "PREMIUM" ? rate.premiumPaise : 0);
}

type Offer = { pricePaise: number; licence: { status: string; kind: string; validUntil: Date } };
export function highestEligible<T extends Offer>(bids: T[], today: string) {
  return bids.reduce<T | undefined>((best, bid) =>
    bid.licence.kind === "TRADER" && licenceState(bid.licence, today) === "VERIFIED" &&
    (!best || bid.pricePaise > best.pricePaise) ? bid : best, undefined);
}

// Convert kg to grams first. Round the cotton amount, then the trader's tax, to paise.
export function auctionEstimate(kg: number, pricePaise: number, taxBps: number) {
  const grams = BigInt(Math.round(kg * 1000));
  const farmer = (grams * BigInt(pricePaise) + BigInt(50000)) / BigInt(100000);
  const tax = (farmer * BigInt(taxBps) + BigInt(5000)) / BigInt(10000);
  return { farmer: Number(farmer), tax: Number(tax), total: Number(farmer + tax) };
}
