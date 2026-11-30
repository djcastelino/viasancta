import SacredTrailsClient from "./SacredTrailsClient";

export const metadata = {
  title: "Sacred Trails of the Saints — Guided 3D Pilgrimage",
  description:
    "Walk in the footsteps of 365 Catholic saints from birthplace to final resting place on an interactive 3D Earth with museum-style artwork and guided voice narration.",
  alternates: {
    canonical: "/sacred-trails",
  },
};

export default function SacredTrailsPage() {
  return <SacredTrailsClient />;
}
