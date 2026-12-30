import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QUIETBUILD FIT",
    short_name: "QuietBuild",
    start_url: "/",
    display: "standalone",
    background_color: "#dde1e6",
    theme_color: "#ffffff",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
  };
}
