import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#111111",
          borderRadius: "38px",
          border: "4px solid rgba(255, 255, 255, 0.18)",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            color: "#FAF9F6",
            fontSize: 76,
            fontWeight: 700,
            letterSpacing: "-3px",
            fontFamily: "sans-serif",
          }}
        >
          DA
        </div>
        <div
          style={{
            position: "absolute",
            right: 28,
            bottom: 30,
            width: 20,
            height: 20,
            borderRadius: "9999px",
            backgroundColor: "#34D399",
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}
