import { expect, test } from "@playwright/test";
import { admin, createMember, emailFor, expectNoHorizontalScroll, runId, signInUrl, watchErrors } from "./support";

const PASSWORD = "correct horse battery";

test("a company creates an account with a password, sets up, signs out, and signs back in", async ({ page }) => {
  const errors: string[] = [];
  watchErrors(page, errors, "newcomer");
  const email = emailFor("pw");
  const company = `E2E Password Freight ${runId}`;

  // Join the tribe: company name, email and password.
  await page.goto("/sign-in");
  await expect(page.getByRole("tab", { name: "Join the tribe" })).toHaveAttribute("aria-selected", "true");
  await page.getByLabel("Company name").fill(company);
  await page.getByLabel("Work email").fill(email);
  // A password that is too short is refused on the field, not sent.
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Join the tribe" }).click();
  await expect(page.getByText("Use at least 8 characters")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  // Hidden while typing; the eye button shows it, and hides it again.
  const passwordBox = page.getByLabel("Password", { exact: true });
  await expect(passwordBox).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(passwordBox).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(passwordBox).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Join the tribe" }).click();

  // The company name carries over; contact name, mobile, country, website and type are asked next.
  await expect(page).toHaveURL(/\/onboarding/);
  await expect(page.getByLabel("Company name")).toHaveValue(company);
  await page.getByLabel("Your name").fill("Pat Password");
  await page.getByLabel("Country").fill("Australia");
  await page.getByLabel("Company website").fill("pw-freight.example.com");
  await page.getByLabel("Your company is a").selectOption("forwarder");
  // No mobile: refused on the field, nothing created.
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Enter your mobile number")).toBeVisible();
  await expect(page).toHaveURL(/\/onboarding/);
  // Everything else typed is still there, so only the mobile needs adding.
  await expect(page.getByLabel("Your name")).toHaveValue("Pat Password");
  await expect(page.getByLabel("Company website")).toHaveValue("pw-freight.example.com");
  await expect(page.getByLabel("Your company is a")).toHaveValue("forwarder");
  await page.getByLabel("Mobile").fill("+61 412 345 678");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  // The contact details are saved on the person's profile.
  await page.goto("/profile");
  await expect(page.getByLabel("Your name")).toHaveValue("Pat Password");
  await expect(page.getByLabel("Phone")).toHaveValue("+61 412 345 678");
  await page.goto("/jobs");
  expect(await expectNoHorizontalScroll(page)).toBe(0);

  // The company is stored as Basic (not verified) with its website on file for the admin to check.
  const row = await admin.from("companies").select("id, name, trust_level").eq("name", company).single();
  expect(row.data).toMatchObject({ name: company, trust_level: "basic" });
  const site = await admin.from("company_sites").select("website").eq("company_id", row.data!.id).single();
  expect(site.data?.website).toBe("https://pw-freight.example.com");

  // Sign out, then sign in again with the same email and password.
  await page.goto("/profile");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);

  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("wrong password here");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password do not match.")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  expect(errors, errors.join("\n")).toEqual([]);
});

test("the same email cannot join twice, and the error says what to do", async ({ page }) => {
  const email = emailFor("dup");
  await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });

  await page.goto("/sign-in");
  await page.getByLabel("Company name").fill(`E2E Dup ${runId}`);
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Join the tribe" }).click();
  await expect(page.getByText("That email already has an account")).toBeVisible();
});

test("forgot password always gives the same answer, whether or not the address has an account", async ({ page }) => {
  const email = emailFor("reset");
  await page.goto("/sign-in?mode=signin");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  // The answer is the same whether or not the address has an account.
  await expect(page.getByText("If that email has an account, we have sent a link to choose a new password.")).toBeVisible();
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(page.getByRole("tab", { name: "Sign in" })).toBeVisible();
});

test("someone who joined by emailed link can set a password on their Profile and then sign in with it", async ({ page }) => {
  const email = emailFor("setpw");
  await createMember(email, { name: `E2E Setpw ${runId}`, role: "forwarder" });
  await page.goto(await signInUrl(email));
  await page.goto("/profile");

  await page.getByLabel("New password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Type it again").fill("something else entirely");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("The two passwords do not match")).toBeVisible();
  // The first box keeps what was typed, so one mistake does not mean starting over.
  await expect(page.getByLabel("New password", { exact: true })).toHaveValue(PASSWORD);

  await page.getByLabel("Type it again").fill(PASSWORD);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("Password saved.")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
});

test("a reset email leads to a new password, and the old way in is closed", async ({ page }) => {
  const email = emailFor("forgot");
  await admin.auth.admin.createUser({ email, password: "the old password!", email_confirm: true });
  const owner = await admin.from("profiles").select("id").eq("email", email).single();
  const co = await admin.from("companies").insert({ name: `E2E Forgot ${runId}`, country: "Australia", role: "forwarder" }).select("id").single();
  await admin.from("profiles").update({ company_id: co.data!.id, full_name: "E2E Forgot", phone: "+61 400 000 000" }).eq("id", owner.data!.id);

  await page.goto("/sign-in?mode=signin");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("we have sent a link to choose a new password")).toBeVisible();

  // Read the email from the local inbox (Mailpit) and follow its link, as the person would.
  let link = "";
  for (let i = 0; i < 20 && !link; i++) {
    const found = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    const id = found.messages?.[0]?.ID;
    if (id) {
      const message = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${id}`)).json();
      link = String(message.Text ?? message.HTML ?? "").match(/https?:\/\/[^\s)"<>]+verify[^\s)"<>]+/)?.[0]?.replace(/&amp;/g, "&") ?? "";
    }
    if (!link) await page.waitForTimeout(500);
  }
  expect(link, "the reset email should contain a link").not.toBe("");

  // Follow the email's link to Supabase and take the redirect it gives back (a one-time code for this app),
  // pointed at the server under test. The browser then opens that, carrying the cookie from the reset request.
  const verified = await fetch(link, { redirect: "manual" });
  const back = verified.headers.get("location") ?? "";
  expect(back, "Supabase should redirect back to the app").toContain("/auth/callback");
  const callback = new URL(back);
  await page.goto(callback.pathname + callback.search);
  await expect(page).toHaveURL(/\/reset-password/);

  await page.getByLabel("New password", { exact: true }).fill("a brand new password");
  await page.getByLabel("Type it again").fill("a brand new password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("Password saved.")).toBeVisible();

  await page.goto("/profile");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("the old password!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password do not match.")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("a brand new password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
});
