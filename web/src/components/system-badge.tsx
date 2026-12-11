import type { SignSystem } from '@isyaread/content';
import { SYSTEM_INFO } from '@/features/learn/systems';

const COLOR: Record<SignSystem, string> = {
  bisindo: 'border-bisindo text-bisindo',
  sibi: 'border-sibi text-sibi',
};

// Every sign carries its system label (brief §4, content rule 1). The name is always written out, so the label does
// not depend on its color.
export function SystemBadge({ system }: { system: SignSystem }) {
  return (
    <span className={`inline-flex items-center rounded-control border px-2 py-0.5 text-sm font-semibold ${COLOR[system]}`}>
      {SYSTEM_INFO[system].name}
    </span>
  );
}
