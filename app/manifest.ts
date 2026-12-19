import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "oneVone FC Mobile",
    short_name: "oneVone",
    start_url: "/",
    icons: [
      { src: "/onevone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/onevone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/onevone-icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
