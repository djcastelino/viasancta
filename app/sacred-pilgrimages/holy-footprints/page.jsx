import HolyFootprintsGame from "../../components/HolyFootprintsGame";

export const metadata = {
  title: 'Holy Footprints',
  description: 'Follow the sacred trail. Guess the holy figure through progressive location and faith clues.',
  alternates: {
    canonical: '/sacred-pilgrimages/holy-footprints',
  },
};

export default function HolyFootprintsPage() {
  return <HolyFootprintsGame />;
}
