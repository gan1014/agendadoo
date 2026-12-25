import type { MetadataRoute } from "next";

import { site, services } from "@/lib/site";
import { getProjects } from "@/lib/projects";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!site.url) return [];

  const projects = await getProjects();

  const routes = [
    "",
    "/services",
    "/work",
    "/about",
    "/process",
    "/pricing",
    "/contact",
    "/privacy-policy",
    ...services.map((service) => `/services/${service.id}`),
    ...projects.map((project) => `/work/${project.slug}`),
  ];

  return routes.map((route) => ({
    url: `${site.url}${route}`,
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
