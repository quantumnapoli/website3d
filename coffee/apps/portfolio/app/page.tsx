import brands from '@/data/brands.json';
import Lab, { type Brand } from '@/components/Lab';

export default function Page() {
  return <Lab brands={brands as Brand[]} />;
}
