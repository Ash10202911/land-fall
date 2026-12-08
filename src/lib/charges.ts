import { msg } from "@/lib/i18n";
import { requiredCategories, type QuoteCategory } from "@/lib/compare";

type Mode = "FCL" | "LCL" | "Air";

/** A standard charge a forwarder can add to a quote with one tap. Names are saved in English on the quote. */
export type StandardCharge = {
  name: string;
  category: Exclude<QuoteCategory, "other">;
  modes: readonly Mode[];
  /** Only offered for these Incoterms, when set. */
  incoterms?: readonly string[];
  /** Only offered when the job has this flag. */
  when?: "dg" | "reefer" | "bmsb" | "overDimension" | "sideLoader" | "tailgate";
};

const SEA: readonly Mode[] = ["FCL", "LCL"];
const ALL: readonly Mode[] = ["FCL", "LCL", "Air"];

export const STANDARD_CHARGES: readonly StandardCharge[] = [
  // Pickup and origin (EXW: everything from the seller's door)
  { name: msg("Pickup cartage"), category: "pickup", modes: ALL },
  { name: msg("Export customs clearance"), category: "pickup", modes: ALL },
  { name: msg("Origin terminal handling (THC)"), category: "pickup", modes: ["FCL"] },
  { name: msg("Origin CFS receiving"), category: "pickup", modes: ["LCL"] },
  { name: msg("Air terminal handling at origin"), category: "pickup", modes: ["Air"] },
  { name: msg("Security screening (X-ray)"), category: "pickup", modes: ["Air"] },
  { name: msg("VGM (verified gross mass)"), category: "pickup", modes: ["FCL"] },
  { name: msg("Origin documentation fee"), category: "pickup", modes: ALL },

  // Main freight
  { name: msg("Ocean freight"), category: "freight", modes: SEA },
  { name: msg("Bunker and fuel surcharges"), category: "freight", modes: SEA },
  { name: msg("Peak season surcharge"), category: "freight", modes: SEA },
  { name: msg("Bill of lading fee"), category: "freight", modes: SEA },
  { name: msg("Air freight (chargeable weight)"), category: "freight", modes: ["Air"] },
  { name: msg("Air fuel surcharge"), category: "freight", modes: ["Air"] },
  { name: msg("Air security surcharge"), category: "freight", modes: ["Air"] },
  { name: msg("Air waybill fee"), category: "freight", modes: ["Air"] },
  { name: msg("Origin terminal handling (THC)"), category: "freight", modes: ["FCL"], incoterms: ["FCA", "FAS"] },
  { name: msg("Dangerous goods surcharge"), category: "freight", modes: ALL, when: "dg" },

  // Destination port or airport
  { name: msg("Destination terminal handling (THC)"), category: "destination", modes: ["FCL"] },
  { name: msg("Destination CFS and deconsolidation"), category: "destination", modes: ["LCL"] },
  { name: msg("International terminal fee"), category: "destination", modes: ["Air"] },
  { name: msg("Delivery order fee"), category: "destination", modes: ALL },
  { name: msg("Port service and infrastructure levies"), category: "destination", modes: SEA },
  { name: msg("Container cleaning"), category: "destination", modes: ["FCL"] },
  { name: msg("Cargo reporting and CMR fee"), category: "destination", modes: ALL },
  { name: msg("Destination documentation fee"), category: "destination", modes: ALL },
  { name: msg("Reefer monitoring and plug-in"), category: "destination", modes: SEA, when: "reefer" },
  { name: msg("Dangerous goods handling"), category: "destination", modes: ALL, when: "dg" },

  // Customs and biosecurity
  { name: msg("Customs clearance"), category: "customs", modes: ALL },
  { name: msg("Import processing charge (government)"), category: "customs", modes: ALL },
  { name: msg("Biosecurity (quarantine) fees"), category: "customs", modes: ALL },
  { name: msg("BMSB treatment"), category: "customs", modes: SEA, when: "bmsb" },
  { name: msg("Import duty and GST (at cost)"), category: "customs", modes: ALL, incoterms: ["DDP"] },

  // Delivery
  { name: msg("Cartage"), category: "delivery", modes: ALL },
  { name: msg("Fuel levy"), category: "delivery", modes: ALL },
  { name: msg("Tolls"), category: "delivery", modes: ALL },
  { name: msg("Side-loader surcharge"), category: "delivery", modes: ["FCL"], when: "sideLoader" },
  { name: msg("Tailgate truck surcharge"), category: "delivery", modes: ["LCL", "Air"], when: "tailgate" },
  { name: msg("Empty container return (de-hire)"), category: "delivery", modes: ["FCL"] },
  { name: msg("Overweight container surcharge"), category: "delivery", modes: ["FCL"] },
  { name: msg("Over-dimension permit and escort"), category: "delivery", modes: ALL, when: "overDimension" },
  { name: msg("Waiting time"), category: "delivery", modes: ALL },
];

export type ChargeJob = {
  incoterm: string;
  mode: Mode;
  services: readonly string[];
  flag_dg: boolean;
  flag_reefer: boolean;
  flag_bmsb: boolean;
  over_dimension: boolean;
  unload_type: string | null;
};

/** The standard charges that fit a job: only the legs it asks forwarders to price, for its mode and flags. */
export function standardChargesFor(job: ChargeJob): StandardCharge[] {
  const legs = new Set<string>(requiredCategories(job.services, job.incoterm));
  const flags = {
    dg: job.flag_dg,
    reefer: job.flag_reefer,
    bmsb: job.flag_bmsb,
    overDimension: job.over_dimension,
    sideLoader: job.unload_type === "side_loader",
    tailgate: job.unload_type === "tailgate",
  };
  return STANDARD_CHARGES.filter(
    (c) =>
      legs.has(c.category) &&
      c.modes.includes(job.mode) &&
      (!c.incoterms || c.incoterms.includes(job.incoterm)) &&
      (!c.when || flags[c.when]),
  );
}
