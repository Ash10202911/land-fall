import { describe, expect, it } from "vitest";
import { planNewCompanyEmail, planVerifiedEmails } from "./notification-plan";

describe("verification emails", () => {
  it("tells the support inbox about a new company, with what to check and where to verify", () => {
    const m = planNewCompanyEmail({
      baseUrl: "https://www.cargotribe.com.au/",
      to: "customerservice@cargotribe.com.au",
      company: { name: "Acme Freight", country: "Australia", role: "agent", website: "https://acme.example.com" },
      ownerEmail: "jo@acme.example.com",
      contact: { name: "Jo Smith", mobile: "+61 400 123 456" },
    });
    expect(m.text).toContain("Contact: Jo Smith, +61 400 123 456");
    expect(m.to).toBe("customerservice@cargotribe.com.au");
    expect(m.subject).toBe("New company to verify: Acme Freight");
    expect(m.text).toContain("Website: https://acme.example.com");
    expect(m.text).toContain("Type: Freight agent");
    expect(m.text).toContain("Signed up as: jo@acme.example.com");
    expect(m.text).toContain("https://www.cargotribe.com.au/admin");
  });

  it("leaves out the sign-up email line when it is not known", () => {
    const m = planNewCompanyEmail({
      baseUrl: "https://x.test",
      to: "a@x.test",
      company: { name: "B", country: "NZ", role: "forwarder", website: "https://b.test" },
      ownerEmail: null,
    });
    expect(m.text).not.toContain("Signed up as");
    expect(m.text).toContain("Type: Freight forwarder");
  });

  it("tells every member of a newly verified company once, in their own language", () => {
    const emails = planVerifiedEmails({
      baseUrl: "https://www.cargotribe.com.au",
      companyName: "Acme Freight",
      members: [
        { email: "jo@acme.test", company: "Acme Freight" },
        { email: "JO@acme.test", company: "Acme Freight" },
        { email: "sam@acme.test", company: "Acme Freight", language: "zh" },
      ],
    });
    expect(emails.map((e) => e.to)).toEqual(["jo@acme.test", "sam@acme.test"]);
    expect(emails[0].subject).toBe("Acme Freight is verified on CargoTribe");
    expect(emails[0].text).toContain("You can now award jobs");
    expect(emails[0].text).toContain("https://www.cargotribe.com.au/jobs");
    expect(emails[1].locale).toBe("zh");
  });
});
