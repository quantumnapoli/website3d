import type { Metadata } from 'next';
import { StudioApp } from '@/components/StudioApp';
import '@/components/experience.css';
import './studio.css';

export const metadata: Metadata = {
  title: 'Sound Architecture Studio',
  description: 'Eight components — Pulse, Bass, Rhythm, Texture, Harmony, Melody, Atmosphere, Elevation — build an audiovisual architecture. Export a poster, share the link.',
};

export default function StudioPage() {
  return <main id="main"><StudioApp /></main>;
}
