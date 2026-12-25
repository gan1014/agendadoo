import "server-only";

import { cache } from "react";
import { getAdminClient } from "@/lib/supabase";

export type Project = {
  slug: string;
  title: string;
  category: string;
  overview: string;
  challenge: string;
  solution: string;
  features: string[];
  cover_image: string;
  live_url: string | null;
  project_type: string;
  featured: boolean;
};

export const getProjects = cache(async (): Promise<Project[]> => {
  const supabase = getAdminClient();

  if (!supabase) return [];

  const { data, error } = await supabase
    .from("projects")
    .select(
      "slug,title,category,overview,challenge,solution,features,cover_image,live_url,project_type,featured"
    )
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Published portfolio could not be loaded.");
    return [];
  }

  return (data ?? []) as Project[];
});
