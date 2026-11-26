export type UserRole = "student" | "researcher" | "faculty" | "adviser" | "professor" | "admin";

export type Account = {
  id: string;
  displayName: string;
  avatarPath: string | null;
  roles: UserRole[];
};

export type CarouselSlide = {
  id: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  ctaLabel: string;
  ctaDestination: string;
  active: boolean;
  position: number;
  focalX: number;
  focalY: number;
  createdAt: string;
  updatedAt: string;
};

export type CarouselConfiguration = {
  slides: CarouselSlide[];
  published: CarouselSlide[] | null;
  revision: number;
  publishedAt: string | null;
};
