"use client";

import { useState } from "react";
import { projects } from "@/data/portfolio";
import { Lightbox } from "@/components/Lightbox";
import { SectionHeader } from "@/components/SectionHeader";
import { WorksWheel } from "@/components/ui/works-wheel";

const items = projects.map(project => ({ title: project.title, image: project.images[0] }));

export function ProjectsSection() {
  const [active, setActive] = useState(0);
  const [gallery, setGallery] = useState<number | null>(null);
  const project = projects[active];
  const opened = gallery === null ? null : projects[gallery];

  return (
    <section id="projects" className="w-full py-16 md:py-20">
      <div className="px-6 md:px-[4vw]">
        <SectionHeader label="PROJECTS" title="Selected Work" className="border-t-0!" />
      </div>
      <WorksWheel items={items} label="Projects" action="Open gallery for" onActiveChange={setActive} onOpen={setGallery}>
        <article className="mt-8 space-y-3">
          <div>
            <p className="font-mono text-xs text-accent">{project.category}</p>
            <h3 className="mt-2 text-xl leading-tight font-semibold">{project.title}</h3>
            <button onClick={() => setGallery(active)} className="mt-3 cursor-pointer text-sm text-fg-secondary underline underline-offset-4 hover:text-accent">
              View screenshots ({project.images.length})
            </button>
          </div>
          <div>
            <p className="text-sm leading-relaxed text-fg-secondary">{project.description}</p>
            <ul aria-label="Technologies" className="mt-3 flex flex-wrap gap-2">
              {project.technologies.map(tech => <li key={tech} className="rounded-sm bg-bg-tertiary px-2 py-1 font-mono text-xs text-fg-secondary">{tech}</li>)}
            </ul>
          </div>
        </article>
      </WorksWheel>
      {opened && <Lightbox images={opened.images} alt={opened.title} description={opened.description} onClose={() => setGallery(null)} />}
    </section>
  );
}
