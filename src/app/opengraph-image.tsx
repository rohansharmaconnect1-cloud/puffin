import { ImageResponse } from "next/og";

export const alt = "Puffin — pay anyone abroad in their own money";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The card people see when the link is shared on X, WhatsApp or iMessage.
export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, fontSize: 44, letterSpacing: -2, color: "#0a0a0b" }}>
          puffin
          <div style={{ width: 12, height: 12, borderRadius: 12, background: "#2853c9", marginBottom: 10 }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 84, letterSpacing: -4, lineHeight: 1.02 }}>
          <span style={{ color: "#0a0a0b" }}>Pay anyone abroad</span>
          <span style={{ color: "#707076" }}>in their own money.</span>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 28, color: "#707076" }}>
          <span>$5 →</span>
          <span style={{ color: "#0a0a0b" }}>R$27.98</span>
          <span>· in about ten seconds · on Celo</span>
        </div>
      </div>
    ),
    size,
  );
}
