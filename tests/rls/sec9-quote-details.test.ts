import { beforeAll, describe, expect, it } from "vitest";
import { dateInDays, inDays, makeUser, twoPorts, type TestUser } from "./helpers";

async function insertAs(user: TestUser, extra: Record<string, unknown>) {
  const [origin, destination] = await twoPorts();
  return user.client
    .from("jobs")
    .insert({
      company_id: user.companyId,
      created_by: user.id,
      direction: "import",
      incoterm: "CIF",
      mode: "FCL",
      origin_port_id: origin,
      destination_port_id: destination,
      container_type: "40HC",
      container_qty: 1,
      cargo_description: "Machinery",
      ready_date: dateInDays(10),
      deadline_at: inDays(2),
      ...extra,
    })
    .select("id")
    .single();
}

describe("quote details", () => {
  let poster: TestUser;
  let forwarder: TestUser;
  beforeAll(async () => {
    poster = await makeUser({ role: "agent", trust: "verified" });
    forwarder = await makeUser({ role: "forwarder" });
  });

  it("stores the shipping line and over-dimension size, visible to forwarders", async () => {
    const job = await insertAs(poster, { shipping_line: "Maersk", over_dimension: true, dimensions: "320 x 240 x 260 cm", weight_kg: 18000 });
    expect(job.error).toBeNull();
    const seen = await forwarder.client.from("jobs").select("shipping_line, over_dimension, dimensions").eq("id", job.data!.id).single();
    expect(seen.data).toEqual({ shipping_line: "Maersk", over_dimension: true, dimensions: "320 x 240 x 260 cm" });
  });

  it("refuses over-dimension without a size, and a piece count below one", async () => {
    expect((await insertAs(poster, { over_dimension: true })).error).not.toBeNull();
    expect((await insertAs(poster, { pieces: 0 })).error).not.toBeNull();
  });

  it("accepts pickup and freight quote lines and refuses unknown categories", async () => {
    const job = await insertAs(poster, { incoterm: "EXW" });
    const line = (category: string) => ({ charge_name: "Charge", amount_minor: 100, currency: "AUD", gst_included: false, category });
    const bad = await forwarder.client.rpc("submit_quote", { p_job_id: job.data!.id, p_valid_until: dateInDays(30), p_notes: "", p_lines: [line("teleport")] });
    expect(bad.error).not.toBeNull();
    const ok = await forwarder.client.rpc("submit_quote", { p_job_id: job.data!.id, p_valid_until: dateInDays(30), p_notes: "", p_lines: [line("pickup"), line("freight")] });
    expect(ok.error).toBeNull();
  });
});
