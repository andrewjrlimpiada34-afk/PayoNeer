import type { CarouselConfiguration } from "./appearance";

export type PublishingEvent = {
  revision: number;
  published: boolean;
  actor_id: string | null;
  created_at: string;
};

export type AdminOverview = {
  configuration: CarouselConfiguration;
  history: PublishingEvent[];
};
