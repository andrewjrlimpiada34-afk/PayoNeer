"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Account, CarouselSlide } from "@/types/appearance";
import { defaultSlides, publishedSlides } from "@/lib/carousel";
import { APPEARANCE_EVENT, LOCAL_AVATAR_KEY, loadLocalCarousel, readLocal, writeLocal } from "@/lib/local-appearance";

type AppearanceContextValue = {
  configured: boolean;
  account: Account | null;
  accountReady: boolean;
  avatarReference: string | null;
  slides: CarouselSlide[];
  error: string;
  refresh: () => Promise<void>;
  saveAvatar: (image: Blob | null) => Promise<void>;
};
const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({ configured, children }: { configured: boolean; children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [accountReady, setAccountReady] = useState(!configured);
  const [avatarReference, setAvatarReference] = useState<string | null>(null);
  const [slides, setSlides] = useState(defaultSlides);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      if (configured) {
        const [accountResponse, carouselResponse] = await Promise.all([
          fetch("/api/account", { cache: "no-store" }), fetch("/api/carousel", { cache: "no-store" }),
        ]);
        const accountData = await accountResponse.json();
        if (!accountResponse.ok) throw new Error(accountData.error || "Your account could not be loaded.");
        setAccount(accountData.account);
        setAvatarReference(accountData.account?.avatarPath ?? null);
        const carouselData = await carouselResponse.json();
        setSlides(carouselData.slides?.length ? carouselData.slides : [defaultSlides[0]]);
        if (!carouselResponse.ok) throw new Error(carouselData.error);
      } else {
        const [configuration, avatar] = await Promise.all([
          loadLocalCarousel(), readLocal<Blob>(LOCAL_AVATAR_KEY),
        ]);
        setSlides(publishedSlides(configuration));
        setAvatarReference(avatar instanceof Blob ? `local-avatar:${avatar.size}:${Date.now()}` : null);
      }
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Appearance settings could not be loaded.");
    } finally { setAccountReady(true); }
  }, [configured]);

  useEffect(() => {
    void refresh();
    const update = () => { void refresh(); };
    window.addEventListener(APPEARANCE_EVENT, update);
    return () => window.removeEventListener(APPEARANCE_EVENT, update);
  }, [refresh]);

  async function saveAvatar(image: Blob | null) {
    if (configured) {
      if (!account) throw new Error("Sign in to change your profile photo.");
      const form = new FormData();
      if (image) form.set("image", image, "profile.webp");
      const response = await fetch("/api/profile/avatar", { method: image ? "POST" : "DELETE", ...(image ? { body: form } : {}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The photo could not be saved.");
    } else {
      await writeLocal(LOCAL_AVATAR_KEY, image);
    }
    await refresh();
  }

  return <AppearanceContext.Provider value={{ configured, account, accountReady, avatarReference, slides, error, refresh, saveAvatar }}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error("AppearanceProvider is required.");
  return value;
}

export function useMediaSource(reference: string | null | undefined, kind: "avatar" | "carousel") {
  const local = reference?.startsWith("local:") || reference?.startsWith("local-avatar:");
  const [localSource, setLocalSource] = useState<string>();
  useEffect(() => {
    if (!local || !reference) return;
    let mounted = true;
    let url: string | undefined;
    setLocalSource(undefined);
    const key = reference.startsWith("local-avatar:") ? LOCAL_AVATAR_KEY : reference;
    readLocal<Blob>(key).then((blob) => {
      if (!mounted || !(blob instanceof Blob)) return;
      url = URL.createObjectURL(blob);
      setLocalSource(url);
    }).catch(() => { if (mounted) setLocalSource(undefined); });
    return () => { mounted = false; if (url) URL.revokeObjectURL(url); };
  }, [local, reference]);
  if (!reference) return undefined;
  if (local) return localSource;
  return reference.startsWith("/") || reference.startsWith("https://") ? reference : `/api/media/${kind}/${reference.split("/").map(encodeURIComponent).join("/")}`;
}
