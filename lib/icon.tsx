import { ImageResponse } from "next/og";
import { logoMarkSvg } from "@/components/Logo";

/** App-Icon als PNG: Hufeisen + M auf waldgrünem Grund */
export function iconResponse(size: number, maskable = false) {
  const svg = logoMarkSvg({ shoe: "#d9b886", mono: "#fbf6ec", bg: "#2f5d50", pad: maskable ? 22 : 10 });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} width={size} height={size} alt="" />
    ),
    { width: size, height: size },
  );
}
