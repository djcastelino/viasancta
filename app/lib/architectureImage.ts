export interface DailyArchitecture {
  name: string;
  location: { city: string; country: string };
  images?: { url: string }[];
}

export function architectureHeroImage(church: DailyArchitecture): string {
  const image = church.images?.[0]?.url;
  return image?.startsWith("/images/architecture/")
    ? image.replace(/\.png$/, ".webp")
    : image || "/images/home/architecture.webp";
}
