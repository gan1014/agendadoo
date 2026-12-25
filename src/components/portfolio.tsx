import Image from "next/image";
import Link from "next/link";

import { getProjects } from "@/lib/projects";
import { DemoShowcase } from "@/components/interactive";

export async function Portfolio({
  featured = false,
}: {
  featured?: boolean;
}) {
  const projects = await getProjects();

  const highlighted = projects.filter((project) => project.featured);

  const visible = featured
    ? (highlighted.length ? highlighted : projects).slice(0, 4)
    : projects;

  if (!visible.length) {
    return <DemoShowcase />;
  }

  return (
    <div className="project-grid">
      {visible.map((project) => (
        <Link
          href={`/work/${project.slug}`}
          className="project-card"
          key={project.slug}
        >
          <div className="project-image">
            <Image
              src={project.cover_image}
              alt={`${project.title} project preview`}
              fill
              sizes="(max-width: 650px) 100vw, 50vw"
            />
          </div>

          <div className="project-details">
            <small>
              {project.category} · {project.project_type}
            </small>

            <h3>{project.title} ↗</h3>
          </div>
        </Link>
      ))}
    </div>
  );
}
