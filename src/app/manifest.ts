import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FUTO Life",
    short_name: "FUTO Life",
    description: "Explore campus, study together and connect with FUTO Life.",
    start_url: "/explore",
    scope: "/",
    display: "standalone",
    background_color: "#20372c",
    theme_color: "#f0b548",
    icons: [
      { src: "/images/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
