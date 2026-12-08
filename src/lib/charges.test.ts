import { describe, expect, it } from "vitest";
import { standardChargesFor, type ChargeJob } from "./charges";
import { requiredCategories } from "./compare";
import { INCOTERMS, MODES, SERVICES } from "./domain";
import { chargeableKg } from "./scope";

const job = (over: Partial<ChargeJob> = {}): ChargeJob => ({
  incoterm: "CIF",
  mode: "FCL",
  services: [...SERVICES],
  flag_dg: false,
  flag_reefer: false,
  flag_bmsb: false,
  over_dimension: false,
  unload_type: null,
  ...over,
});
const names = (over: Partial<ChargeJob>) => standardChargesFor(job(over)).map((c) => c.name);

describe("standardChargesFor", () => {
  it("offers charges for every leg asked, for every Incoterm and mode", () => {
    for (const incoterm of INCOTERMS) {
      for (const mode of MODES) {
        const offered = new Set(standardChargesFor(job({ incoterm, mode })).map((c) => c.category));
        expect([...offered].sort(), `${incoterm} ${mode}`).toEqual([...requiredCategories(SERVICES, incoterm)].sort());
      }
    }
  });

  it("adds pickup only for EXW and freight only where the buyer arranges it", () => {
    expect(requiredCategories([], "EXW")).toEqual(["pickup", "freight"]);
    expect(requiredCategories([], "FOB")).toEqual(["freight"]);
    expect(requiredCategories([], "CIF")).toEqual([]);
  });

  it("uses terminal handling for sea and the terminal fee for air", () => {
    expect(names({ mode: "FCL" })).toContain("Destination terminal handling (THC)");
    expect(names({ mode: "Air" })).toContain("International terminal fee");
    expect(names({ mode: "Air" })).not.toContain("Destination terminal handling (THC)");
    expect(names({ mode: "Air", incoterm: "EXW" })).toContain("Air freight (chargeable weight)");
    expect(names({ mode: "Air", incoterm: "EXW" })).not.toContain("Ocean freight");
  });

  it("offers duty only for DDP, and surcharges only when the job calls for them", () => {
    expect(names({ incoterm: "DDP" })).toContain("Import duty and GST (at cost)");
    expect(names({})).not.toContain("Import duty and GST (at cost)");
    expect(names({})).not.toContain("Over-dimension permit and escort");
    expect(names({ over_dimension: true, unload_type: "side_loader" })).toEqual(
      expect.arrayContaining(["Over-dimension permit and escort", "Side-loader surcharge"]),
    );
  });
});

describe("chargeableKg", () => {
  it("takes the greater of actual and volume weight", () => {
    expect(chargeableKg(100, 2)).toBe(334);
    expect(chargeableKg(500, 1)).toBe(500);
  });
});
