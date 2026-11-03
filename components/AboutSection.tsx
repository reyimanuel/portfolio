"use client";

import { profile } from "@/data/portfolio";
import { SectionHeader } from "@/components/SectionHeader";
import ProfileCard from "@/components/ui/profile-card";

export function AboutSection() {
  return (
    <section id="about" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeader label="ABOUT" title="A Bit More" />

        <div className="mt-16 flex flex-col gap-12 md:flex-row md:items-start md:gap-16">
          {/* Left column */}
          <div className="min-w-0 md:flex-1">
            <p className="text-lg leading-relaxed text-fg-secondary whitespace-pre-wrap">
              {profile.bio}
            </p>
            <p className="mt-4 leading-relaxed text-fg-secondary">
              Currently based in {profile.location}.{" "}
              <a
                href="#contact"
                className="text-accent underline-offset-4 hover:underline"
              >
                Contact me for more info!
              </a>
            </p>
          </div>

          {/* Right column — Interactive profile card */}
          <div className="flex w-full items-start justify-center md:w-100 md:shrink-0 md:justify-end">
            <ProfileCard
              name={profile.name}
              title={profile.title}
              handle="reyimanuel"
              status="Available"
              contactText="Contact"
              avatarUrl="/about.png"
              miniAvatarUrl="/about.png"
              holo={0.7}
              glare={0.45}
              tiltStrength={10}
              parallax={7}
              radius={14}
              enableTilt
              intro
              showUserInfo
              enableMobileTilt={false}
              theme="dark"
              onContactClick={() => {
                window.location.hash = "contact";
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
