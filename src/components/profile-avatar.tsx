"use client";

import { useState } from "react";
import { useAppearance, useMediaSource } from "./appearance-provider";
import { useDemo } from "./demo-provider";

export function ProfileAvatar({ name, reference, initials: suppliedInitials, small = false, large = false, className = "" }: { name: string; reference?: string | null; initials?: string; small?: boolean; large?: boolean; className?: string }) {
  const source = useMediaSource(reference, "avatar");
  const [failedSource, setFailedSource] = useState<string>();
  const initials = suppliedInitials || name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "PN";
  return <span className={`avatar ${small ? "avatar-small" : ""} ${large ? "avatar-large" : ""} ${className}`} role="img" aria-label={`${name}'s profile picture`}>
    {source && source !== failedSource ? <img src={source} alt="" width={large ? 96 : small ? 36 : 52} height={large ? 96 : small ? 36 : 52} onError={() => setFailedSource(source)} /> : initials}
  </span>;
}

export function CurrentUserAvatar({ small = false, large = false }: { small?: boolean; large?: boolean }) {
  const { state } = useDemo();
  const { account, avatarReference } = useAppearance();
  return <ProfileAvatar name={account?.displayName ?? state.profile.name} reference={avatarReference} small={small} large={large} />;
}
