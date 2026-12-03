import { describe, expect, it } from "vitest";
import {
  newPasswordSchema,
  onboardingSchema,
  passwordSchema,
  passwordSignInSchema,
  profileSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
  websiteSchema,
} from "./auth";

describe("signInSchema", () => {
  it("normalises a valid email", () => {
    expect(signInSchema.parse({ email: "  Agent@Demo.TEST " }).email).toBe("agent@demo.test");
  });
  it("rejects a bad email", () => {
    expect(signInSchema.safeParse({ email: "nope" }).success).toBe(false);
  });
});

describe("onboardingSchema", () => {
  const person = { fullName: "Li Wei", mobile: "+86 138 0013 8000" };
  it("accepts the company fields with a contact name and mobile", () => {
    const r = onboardingSchema.safeParse({ ...person, companyName: "Acme Freight", country: "China", role: "agent", website: "acme.com" });
    expect(r.success).toBe(true);
  });
  it("rejects an unknown role and a short name", () => {
    const ok = { ...person, country: "China", website: "acme.com" };
    expect(onboardingSchema.safeParse({ ...ok, companyName: "A", role: "agent" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...ok, companyName: "Acme", role: "admin" }).success).toBe(false);
  });
  it("needs a website", () => {
    expect(onboardingSchema.safeParse({ ...person, companyName: "Acme", country: "China", role: "agent" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...person, companyName: "Acme", country: "China", role: "agent", website: "  " }).success).toBe(false);
  });
  it("needs a contact name and a full mobile number", () => {
    const company = { companyName: "Acme", country: "China", role: "agent", website: "acme.com" };
    expect(onboardingSchema.safeParse({ ...company, mobile: person.mobile }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...company, fullName: "Li Wei" }).success).toBe(false);
    for (const bad of ["", "   ", "call me", "12345", "+61 4"]) {
      expect(onboardingSchema.safeParse({ ...company, ...person, mobile: bad }).success, bad).toBe(false);
    }
    expect(onboardingSchema.safeParse({ ...company, ...person, mobile: "0412 345 678" }).success).toBe(true);
  });
});

describe("websiteSchema", () => {
  it("adds https when the scheme is missing and keeps the path", () => {
    expect(websiteSchema.parse("acme.com")).toBe("https://acme.com");
    expect(websiteSchema.parse("  WWW.Acme-Freight.com.au/about ")).toBe("https://www.acme-freight.com.au/about");
    expect(websiteSchema.parse("http://acme.cn")).toBe("http://acme.cn");
  });
  it("rejects things that are not a website", () => {
    for (const bad of ["acme", "not a website", "javascript:alert(1)", "ftp://acme.com", "https://", "a b.com", "localhost", "https://192.168.0.1"]) {
      expect(websiteSchema.safeParse(bad).success, bad).toBe(false);
    }
  });
});

describe("profileSchema", () => {
  it("turns an empty phone into null", () => {
    expect(profileSchema.parse({ fullName: "Li Wei", phone: "" }).phone).toBeNull();
  });
  it("rejects letters in a phone number", () => {
    expect(profileSchema.safeParse({ fullName: "Li Wei", phone: "call me" }).success).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("allows relative paths and blocks open redirects", () => {
    expect(safeNextPath("/jobs/123")).toBe("/jobs/123");
    expect(safeNextPath("//evil.com")).toBe("/jobs");
    expect(safeNextPath("https://evil.com")).toBe("/jobs");
    expect(safeNextPath(null)).toBe("/jobs");
  });
});

describe("passwords", () => {
  it("needs 8 to 72 characters", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(7)).success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(8)).success).toBe(true);
    expect(passwordSchema.safeParse("a".repeat(72)).success).toBe(true);
    expect(passwordSchema.safeParse("a".repeat(73)).success).toBe(false);
  });
  it("accepts spaces and symbols, and does not trim them", () => {
    expect(passwordSchema.parse("  two words!  ")).toBe("  two words!  ");
  });
});

describe("signUpSchema", () => {
  const ok = { companyName: "Acme Freight", email: " Boss@Acme.COM ", password: "correct horse battery" };
  it("takes company name, email and password, and cleans the email", () => {
    const r = signUpSchema.parse(ok);
    expect(r.email).toBe("boss@acme.com");
    expect(r.companyName).toBe("Acme Freight");
  });
  it("refuses a missing company name, a bad email or a short password", () => {
    expect(signUpSchema.safeParse({ ...ok, companyName: "" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, email: "nope" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, password: "1234567" }).success).toBe(false);
  });
});

describe("passwordSignInSchema and newPasswordSchema", () => {
  it("sign-in only needs something typed, so an old short password can still be tried", () => {
    expect(passwordSignInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(passwordSignInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
  it("a new password must be typed twice the same way", () => {
    expect(newPasswordSchema.safeParse({ password: "long enough pw", confirm: "long enough pw" }).success).toBe(true);
    const r = newPasswordSchema.safeParse({ password: "long enough pw", confirm: "different pw!!" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(["confirm"]);
  });
});
