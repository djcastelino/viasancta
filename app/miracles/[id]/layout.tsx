import type { Metadata } from "next";
import miracles from "@/src/eucharistic-miracles.json";

interface MiracleRecord {
  id: string;
  name?: string;
  location?: { city?: string; country?: string };
  date?: { year?: number | string; displayDate?: string };
  description?: string;
  narrative?: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const found = (miracles as unknown as MiracleRecord[]).find(
    (m) => m.id === id || m.id === decodedId
  );

  if (!found) {
    return {
      title: "Eucharistic Miracle",
      robots: { index: false, follow: false },
    };
  }

  const place = [found.location?.city, found.location?.country]
    .filter(Boolean)
    .join(", ");
  const dateLabel = found.date?.displayDate || (found.date?.year ? String(found.date.year) : "");
  const titleParts = [found.name || "Eucharistic Miracle"];
  if (dateLabel) titleParts.push(`(${dateLabel})`);
  if (place) titleParts.push(`— ${place}`);
  const title = titleParts.join(" ");

  const rawDesc = (found.description || found.narrative || "").replace(/\s+/g, " ").trim();
  const description =
    rawDesc.length > 160
      ? `${rawDesc.slice(0, 157).trimEnd()}…`
      : rawDesc || `Historical account and guided audio pilgrimage for ${found.name}.`;

  const canonicalPath = `/miracles/${encodeURIComponent(found.id)}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${title} | Divine Pilgrim`,
      description,
      url: `https://www.divinepilgrim.com${canonicalPath}`,
    },
  };
}

export default function MiracleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
