import defaultBrand from "@theme/brand.default.json";
import { NextResponse, NextRequest } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ cuid: string }> }
) {
  const { cuid } = await params;
  let identity = defaultBrand.identity;

  if (cuid !== "default") {
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "";
      const res = await fetch(`${apiBase}/api/v1/branding/${cuid}`, {
        next: { revalidate: 3600 },
      });
      if (res.ok) {
        const brand = await res.json();
        identity = { ...identity, ...(brand.identity ?? {}) };
      }
    } catch {
      // fallback to default
    }
  }

  const manifest = {
    name: identity.appName,
    short_name: identity.appName,
    description: `${identity.appName} Property Management Platform`,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: identity.primaryHex ?? "#062f4f",
    icons: [
      {
        src: identity.logoIconUrl ?? "/assets/imgs/icon-36.svg",
        sizes: "36x36",
        type: "image/svg+xml",
      },
      {
        src: identity.logoIconUrl ?? "/assets/imgs/logo-icon.svg",
        sizes: "64x64",
        type: "image/svg+xml",
      },
      {
        src: identity.logoUrl ?? "/assets/imgs/logo-compact-light.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
