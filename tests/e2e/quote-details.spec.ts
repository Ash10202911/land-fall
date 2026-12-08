import { expect, test } from "@playwright/test";
import { createMember, emailFor, expectNoHorizontalScroll, runId, signInUrl, watchErrors } from "./support";

const isoDate = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

test("a CIF job asks for the shipping line and delivery details, and the forwarder adds standard charges", async ({ browser }) => {
  const errors: string[] = [];
  await createMember(emailFor("qd-agent"), { name: `E2E Qd Agent ${runId}`, role: "agent", trust: "verified", country: "China" });
  await createMember(emailFor("qd-fwd"), { name: `E2E Qd Forwarder ${runId}`, role: "forwarder" });

  const open = async (label: string, email: string) => {
    const context = await browser.newContext(test.info().project.use);
    const page = await context.newPage();
    watchErrors(page, errors, label);
    await page.goto(await signInUrl(email));
    return page;
  };

  const agent = await open("agent", emailFor("qd-agent"));
  await agent.goto("/post");
  await agent.locator("#originPortId").fill("Shenzhen");
  await agent.getByRole("option", { name: /Shenzhen \(CNSZX\)/ }).click();
  await agent.locator("#destinationPortId").fill("Melbourne");
  await agent.getByRole("option", { name: /Melbourne \(AUMEL\)/ }).click();
  await agent.locator("#cargoDescription").fill(`E2E press ${runId}`);
  await agent.locator("#readyDate").fill(isoDate(10));
  await agent.getByRole("button", { name: "CIF", exact: true }).click();
  await agent.getByRole("button", { name: /Delivery/ }).first().click();

  // Nothing is posted until the shipping line and total weight are answered.
  await agent.getByRole("button", { name: "Post request" }).click();
  await expect(agent.getByText("Enter the shipping line, or choose Not known yet")).toBeVisible();
  await expect(agent.getByText("Enter the total weight in kg")).toBeVisible();

  await agent.locator("#shippingLine").fill("Maersk");
  await agent.getByRole("button", { name: "Over-dimension" }).click();
  await agent.locator("#dimensions").fill("320 x 240 x 260 cm, 1800 kg");
  await agent.locator("#deliverySuburb").fill("Dandenong South VIC");
  await agent.locator("#deliveryPostcode").fill("3175");
  await agent.getByRole("button", { name: "Side-loader" }).click();
  await agent.locator("#weightKg").fill("18000");
  expect(await expectNoHorizontalScroll(agent)).toBe(0);
  await agent.screenshot({ path: "test-results/quote-details-post.png", fullPage: true });
  await agent.getByRole("button", { name: "Post request" }).click();
  await expect(agent).toHaveURL(/\/jobs\/[0-9a-f-]{36}$/);
  const jobUrl = new URL(agent.url()).pathname;
  await expect(agent.getByText("Maersk")).toBeVisible();
  await expect(agent.getByText("18000 kg")).toBeVisible();
  await expect(agent.getByText("320 x 240 x 260 cm, 1800 kg")).toBeVisible();

  const fwd = await open("forwarder", emailFor("qd-fwd"));
  await fwd.goto(jobUrl);
  await fwd.getByText("Add standard charges for this job").click();
  // CIF: the seller pays the freight, so only the destination side is offered.
  await expect(fwd.getByRole("button", { name: "Ocean freight" })).toHaveCount(0);
  await fwd.getByRole("button", { name: "Destination terminal handling (THC)" }).click();
  await fwd.getByRole("button", { name: "Side-loader surcharge" }).click();
  await expect(fwd.locator("#charge-0")).toHaveValue("Destination terminal handling (THC)");
  await expect(fwd.locator("#category-1")).toHaveValue("delivery");
  expect(await expectNoHorizontalScroll(fwd)).toBe(0);
  await fwd.screenshot({ path: "test-results/quote-details-quote.png", fullPage: true });
  await fwd.locator("#amount-0").fill("420");
  await fwd.locator("#amount-1").fill("180");
  await fwd.getByRole("button", { name: "Send sealed quote" }).click();
  await expect(fwd.getByRole("heading", { name: "Your quote" })).toBeVisible();

  expect(errors, errors.join("\n")).toEqual([]);
});
