import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, watchErrors } from "./support";

test("a shared link shows the CargoTribe card: share tags are on the page and the picture loads signed out", async ({ page, request }) => {
  await page.goto("/sign-in");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "CargoTribe: Freight's easier with friends");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  // A production build uses metadataBase (the real domain); `next dev` uses the address being served.
  const origin = new URL(image!).origin;
  expect(["https://www.cargotribe.com.au", new URL(page.url()).origin]).toContain(origin);
  expect(new URL(image!).pathname).toBe("/opengraph-image");
  // Facebook groups shares by og:url, so every page points at the one home address.
  const shareUrl = await page.locator('meta[property="og:url"]').getAttribute("content");
  expect(["https://www.cargotribe.com.au", new URL(page.url()).origin]).toContain(new URL(shareUrl!).origin);
  expect(new URL(shareUrl!).pathname).toBe("/");

  // LinkedIn and others fetch the picture without signing in, so it must not redirect to /sign-in.
  const res = await request.get(new URL(image!).pathname, { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
});

test("the landing-page videos load for a signed-out visitor, not a redirect to sign-in", async ({ request }) => {
  for (const name of ["video-post", "video-compare", "video-quote"]) {
    const res = await request.get(`/marketing/${name}.webm`, { maxRedirects: 0 });
    expect(res.status(), name).toBe(200);
    expect(res.headers()["content-type"], name).toBe("video/webm");
  }
});

test("the sign-in page is the CargoTribe landing page: sign-in up front, and the demos respond to taps", async ({ page }) => {
  const errors: string[] = [];
  watchErrors(page, errors, "visitor");
  await page.goto("/sign-in");

  // The pitch and the way in are on the first screen.
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Freight's easier with friends");
  await expect(page.getByRole("img", { name: "CargoTribe" }).first()).toBeVisible();
  await expect(page.getByLabel("Company name")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Join the tribe" })).toBeVisible();

  // "A day on CargoTribe": tapping a step changes the story and the screen.
  await page.getByRole("tab", { name: "Mei compares" }).click();
  await expect(page.getByText("One glance shows who covers what.")).toBeVisible();
  await expect(page.getByText("Lowest complete quote").first()).toBeVisible();
  await page.getByRole("tab", { name: "Awarded. Now talk." }).click();
  await expect(page.getByText("Dan Whitfield")).toBeVisible();

  // The mess it replaces: a real-looking inbox next to the same quotes laid out side by side.
  await page.getByText("Inbox · 47 unread").scrollIntoViewIfNeeded();
  await expect(page.getByText("Inbox · 47 unread")).toBeVisible();
  await expect(page.getByText("Does not include: Delivery").first()).toBeVisible();

  // Quoting is quick, at a desk first and on a phone too: tap through the three steps.
  await page.getByRole("tab", { name: "Check it" }).scrollIntoViewIfNeeded();
  await page.getByRole("tab", { name: "Check it" }).click();
  await expect(page.getByText("Your quote is already filled in.")).toBeVisible();
  await page.getByRole("tab", { name: "Send it" }).click();
  await expect(page.getByText("One click, and it is sent.")).toBeVisible();
  await expect(page.getByText("Quote sent").first()).toBeVisible();

  // Real recordings, side by side: tap one and it plays where it is; the others keep their play button.
  await page.getByRole("button", { name: "Play: Quote fast" }).scrollIntoViewIfNeeded();
  await expect(page.getByText("Your rate card does the typing.")).toBeVisible();
  await page.getByRole("button", { name: "Play: Quote fast" }).click();
  await expect(page.locator("video[aria-label='Screen recording: Quote fast']")).toHaveAttribute("src", /video-quote\.webm/);
  await expect(page.getByRole("button", { name: "Play: Post a job" })).toBeVisible();
  for (const file of ["video-post", "video-compare", "video-quote"]) {
    const res = await page.request.get(`/marketing/${file}.webm`);
    expect(res.status(), file).toBe(200);
  }

  // Pick a lane and see the email a forwarder would get.
  await page.getByRole("button", { name: "Europe" }).first().scrollIntoViewIfNeeded();
  await page.getByRole("group", { name: "Origin country" }).getByRole("button", { name: "Europe" }).click();
  await page.getByRole("group", { name: "Destination port" }).getByRole("button", { name: "New Zealand" }).click();
  await expect(page.getByText("New job on your lane: Europe to New Zealand")).toBeVisible();

  // The footer gives a way to reach a person.
  const support = page.getByRole("link", { name: "customerservice@cargotribe.com.au" });
  await support.scrollIntoViewIfNeeded();
  await expect(support).toHaveAttribute("href", "mailto:customerservice@cargotribe.com.au");

  // The closing button takes the visitor back to the form.
  await page.getByRole("link", { name: "Join the tribe" }).click();
  await expect(page.locator("#sign-in")).toBeInViewport();
  expect(await expectNoHorizontalScroll(page)).toBe(0);
  expect(errors, errors.join("\n")).toEqual([]);
});
