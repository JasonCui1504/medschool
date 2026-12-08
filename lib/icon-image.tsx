import { ImageResponse } from "next/og";

/** The app icon (a green cross on the dark surface) as a PNG of the given size. */
export function iconImage(size: number, padded = false) {
  const arm = size * (padded ? 0.13 : 0.19);
  const len = size * (padded ? 0.42 : 0.56);
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, background: "#141c17", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <div style={{ position: "absolute", width: arm, height: len, background: "#4a7c59" }} />
        <div style={{ position: "absolute", width: len, height: arm, background: "#4a7c59" }} />
      </div>
    ),
    { width: size, height: size }
  );
}
