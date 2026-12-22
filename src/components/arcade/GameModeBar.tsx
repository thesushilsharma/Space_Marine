"use client";

import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface SiblingGameLink {
  href: string;
  label: string;
  icon: ReactNode;
  toneClass: string;
}

interface GameModeBarProps {
  badgeLabel: string;
  badgeIcon: ReactNode;
  badgeClassName?: string;
  siblings: SiblingGameLink[];
  muted: boolean;
  onToggleMute: () => void;
}

export function GameModeBar({
  badgeLabel,
  badgeIcon,
  badgeClassName,
  siblings,
  muted,
  onToggleMute,
}: GameModeBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Badge variant="secondary" className={badgeClassName}>
        {badgeIcon}
        <span>{badgeLabel}</span>
      </Badge>

      <div className="flex flex-wrap items-center gap-1.5">
        {siblings.map((sibling) => (
          <Button
            key={sibling.href}
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={sibling.href} />}
            className={sibling.toneClass}
          >
            {sibling.href === "/" && <ArrowLeft data-icon="inline-start" />}
            {sibling.icon}
            <span>{sibling.label}</span>
          </Button>
        ))}

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onToggleMute}
          aria-pressed={!muted}
          aria-label={muted ? "Unmute Audio" : "Mute Audio"}
          title={muted ? "Unmute Audio" : "Mute Audio"}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
      </div>
    </div>
  );
}
