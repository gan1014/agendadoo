import { getProjects } from "@/lib/projects";
import { DemoShowcase } from "@/components/interactive";
import { ProjectCard } from "@/components/project-card";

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
        <ProjectCard key={project.slug} project={project} />
      ))}
    </div>
  );
}
