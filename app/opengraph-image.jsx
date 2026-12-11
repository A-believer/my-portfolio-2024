import { ImageResponse } from "next/og";

export const alt = "David Abolade — Full-Stack Software Developer";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#111111",
          color: "#EDEDED",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          backgroundImage:
            "radial-gradient(circle at 85% 20%, rgba(52, 211, 153, 0.12), transparent 45%), radial-gradient(circle at 15% 85%, rgba(255, 255, 255, 0.05), transparent 45%)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 72,
              height: 72,
              borderRadius: "18px",
              backgroundColor: "#171717",
              border: "2px solid rgba(255, 255, 255, 0.2)",
              position: "relative",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: "-1px",
                color: "#FAF9F6",
              }}
            >
              DA
            </div>
            <div
              style={{
                position: "absolute",
                right: 10,
                bottom: 10,
                width: 9,
                height: 9,
                borderRadius: "9999px",
                backgroundColor: "#34D399",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 16px",
              borderRadius: "9999px",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              backgroundColor: "#171717",
              fontSize: 18,
              color: "#A1A1AA",
            }}
          >
            davedev.vercel.app
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 64,
              fontWeight: 700,
              letterSpacing: "-2px",
              color: "#FAF9F6",
              lineHeight: 1.08,
            }}
          >
            David Abolade
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              color: "#A1A1AA",
              lineHeight: 1.35,
            }}
          >
            Full-Stack Software Developer &amp; Product Builder
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            paddingTop: "24px",
            fontSize: 20,
            color: "#73737A",
          }}
        >
          <div style={{ display: "flex" }}>
            Lagos, Nigeria · Full-Stack SaaS, Healthcare &amp; Web Apps
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              color: "#34D399",
            }}
          >
            Open to work &amp; collaborate
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
