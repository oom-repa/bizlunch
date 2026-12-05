import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pracovní oběd – networking",
    short_name: "Pracovní oběd",
    description: "Vypiš, kdy a kde jdeš na oběd, a poznej nové lidi z byznysu.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#047857",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
