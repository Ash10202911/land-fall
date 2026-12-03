import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * The picture LinkedIn, WhatsApp, Slack and email apps show when someone shares a CargoTribe link.
 * It uses the landing page's warm colours and display font, and is built once at build time.
 */
export const alt = "CargoTribe: Freight's easier with friends. Sealed freight quotes for agents and forwarders.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ROWS = [
  { name: "Forwarder A", price: "AUD 2,480", best: true },
  { name: "Forwarder B", price: "AUD 2,915", best: false },
  { name: "Forwarder C", price: "AUD 3,140", best: false },
];

export default async function Image() {
  const [bold, medium, icon] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/fonts/BricolageGrotesque-800.ttf")),
    readFile(join(process.cwd(), "src/assets/fonts/BricolageGrotesque-500.ttf")),
    readFile(join(process.cwd(), "public/brand/cargotribe-icon.png")),
  ]);
  const iconSrc = `data:image/png;base64,${icon.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(160deg, #fff4e3 0%, #fdeedd 40%, #eaf4fc 100%)",
          fontFamily: "Bricolage",
          color: "#0b2f57",
          padding: "56px 64px",
        }}
      >
        {/* Soft warm and sky glows, as on the landing page. */}
        <div style={{ position: "absolute", right: -120, top: -140, width: 520, height: 520, borderRadius: 9999, background: "rgba(255,217,160,0.55)", display: "flex" }} />
        <div style={{ position: "absolute", left: -160, bottom: -200, width: 520, height: 520, borderRadius: 9999, background: "rgba(191,227,251,0.6)", display: "flex" }} />

        {/* Left: who we are and what it does. */}
        <div style={{ display: "flex", flexDirection: "column", width: 660, justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={iconSrc} width={72} height={72} alt="" style={{ borderRadius: 18 }} />
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>CargoTribe</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 26, fontWeight: 500, color: "#c2620f", marginBottom: 10 }}>For freight agents and forwarders</div>
            <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1, letterSpacing: -2.5 }}>Freight&apos;s easier with friends.</div>
            <div style={{ fontSize: 26, fontWeight: 500, lineHeight: 1.35, color: "#4a6785", marginTop: 22 }}>
              Post a job, get sealed quotes, award the best one. Imports and exports, Australia and New Zealand.
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ display: "flex", background: "#ffb454", color: "#0b2f57", fontSize: 28, fontWeight: 800, padding: "14px 30px", borderRadius: 18 }}>
              Join the tribe →
            </div>
            <div style={{ fontSize: 26, fontWeight: 500, color: "#0b3a6e" }}>cargotribe.com.au</div>
          </div>
        </div>

        {/* Right: a sealed-quotes card, the idea at a glance. */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "flex-end" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 410,
              background: "#ffffff",
              borderRadius: 28,
              padding: "26px 26px 22px",
              boxShadow: "0 24px 60px -20px rgba(11,58,110,0.35)",
              border: "1px solid #f0e1cb",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ fontSize: 26, fontWeight: 800 }}>Your quotes</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 18, fontWeight: 500, color: "#0c5a9c", background: "#eef6fd", padding: "6px 12px", borderRadius: 9999 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0c5a9c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                Sealed
              </div>
            </div>
            {ROWS.map((r) => (
              <div
                key={r.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "16px 18px",
                  marginTop: 10,
                  borderRadius: 18,
                  background: r.best ? "#fff4e3" : "#f7f9fc",
                  border: r.best ? "2px solid #ffb454" : "2px solid transparent",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{r.name}</div>
                  {r.best ? <div style={{ fontSize: 17, fontWeight: 500, color: "#c2620f" }}>Lowest complete quote</div> : null}
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: "#0b3a6e", flexShrink: 0, whiteSpace: "nowrap", marginLeft: 12 }}>{r.price}</div>
              </div>
            ))}
            <div style={{ fontSize: 17, fontWeight: 500, color: "#5a6f86", marginTop: 16 }}>Contact details open only after you award.</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Bricolage", data: bold, weight: 800, style: "normal" },
        { name: "Bricolage", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
