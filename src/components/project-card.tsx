"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";

import type { Project } from "@/lib/projects";

export function ProjectCard({ project }: { project: Project }) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const [hovered, setHovered] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });

  function updateCursor(clientX: number, clientY: number) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCursor({
      x: clientX - rect.left,
      y: clientY - rect.top,
    });
  }

  return (
    <Link
      ref={cardRef}
      href={`/work/${project.slug}`}
      className="project-card"
      onMouseEnter={(e) => {
        setHovered(true);
        updateCursor(e.clientX, e.clientY);
      }}
      onMouseMove={(e) => updateCursor(e.clientX, e.clientY)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="project-image">
        <Image
          src={project.cover_image}
          alt={`${project.title} project preview`}
          fill
          sizes="(max-width: 650px) 100vw, 50vw"
        />

        <div
          className={`cursor-view-badge ${hovered ? "is-visible" : ""}`}
          style={{
            left: `${cursor.x}px`,
            top: `${cursor.y}px`,
          }}
          aria-hidden="true"
        >
          <span>VIEW</span>
          <ArrowUpRight size={14} />
        </div>
      </div>

      <div className="project-details">
        <small>
          {project.category} · {project.project_type}
        </small>

        <h3>{project.title} ↗</h3>
      </div>
    </Link>
  );
}
