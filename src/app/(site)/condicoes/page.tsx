import { notFound } from 'next/navigation';
import { enabled } from '../../../condicoes/enabled';
import Conditions from '../../../condicoes/Conditions';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../../../condicoes/conditions.css';

export const metadata = { title: 'Condições · Ria de Aveiro | Nacional Classe Vouga' };

export default function Page() {
  if (!enabled) notFound();
  return <Conditions />;
}
