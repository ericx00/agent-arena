import { Arena } from '@/components/Arena';
import { arenaStatus } from '@/lib/status';

export default function Home() {
  const status = arenaStatus();
  return (
    <div className="fullscreen-terminal">
      <Arena initialStatus={status} />
    </div>
  );
}
