import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "BroncoBoard — CPP Discord Directory";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "flex-start",
          background: "#1E4D2B",
          padding: "72px 80px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Gold top accent bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 8,
            background: "#F9AD16",
          }}
        />

        {/* Subtle grid texture overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(circle at 80% 20%, #2E7849 0%, transparent 55%)",
            opacity: 0.6,
          }}
        />

        {/* Logo mark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 88,
            height: 88,
            borderRadius: 22,
            background: "#142319",
            border: "1.5px solid #243329",
            marginBottom: 48,
            position: "relative",
          }}
        >
          <span
            style={{
              color: "#86CFA1",
              fontSize: 30,
              fontWeight: 800,
              letterSpacing: -1,
            }}
          >
            BB
          </span>
          <div
            style={{
              position: "absolute",
              top: 12,
              right: 12,
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: "#F9AD16",
            }}
          />
        </div>

        {/* Title */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 0, marginBottom: 16 }}>
          <span
            style={{
              color: "#FAF8F4",
              fontSize: 68,
              fontWeight: 800,
              letterSpacing: -2,
              lineHeight: 1,
            }}
          >
            BroncoBoard
          </span>
          <span
            style={{
              color: "#F9AD16",
              fontSize: 68,
              fontWeight: 800,
              letterSpacing: -2,
              lineHeight: 1,
            }}
          >
            .org
          </span>
        </div>

        {/* Tagline */}
        <div
          style={{
            color: "#86CFA1",
            fontSize: 28,
            fontWeight: 600,
            letterSpacing: 0,
            marginBottom: 20,
          }}
        >
          CPP Discord Directory
        </div>

        {/* Description */}
        <div
          style={{
            color: "#4A9B6A",
            fontSize: 22,
            fontWeight: 400,
            lineHeight: 1.5,
            maxWidth: 700,
          }}
        >
          Browse and join verified Discord servers for Cal Poly Pomona students —
          class servers, clubs, housing, and more.
        </div>

        {/* Bottom-right CPP badge */}
        <div
          style={{
            position: "absolute",
            bottom: 72,
            right: 80,
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: "#235E36",
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: 1,
          }}
        >
          CAL POLY POMONA
        </div>
      </div>
    ),
    { ...size }
  );
}
