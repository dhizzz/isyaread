import type { SignSystem } from '@isyaread/content';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { SITE_NAME } from '@/lib/site';

// Light theme values from globals.css. ImageResponse cannot read CSS variables, so they are repeated here.
const COLOR = { bg: '#fafaf7', text: '#1b1f24', muted: '#5b6470', primary: '#1d5fd1', bisindo: '#6b3fa0', sibi: '#0f6b63' };
const SYSTEM_COLOR: Record<SignSystem, string> = { bisindo: COLOR.bisindo, sibi: COLOR.sibi };

type Props = {
  title: string;
  subtitle: string;
  /** Shown as the same outlined label the site uses, so a shared sign is never mistaken for the other system. */
  system?: SignSystem;
};

/**
 * The picture shown when a link is shared. Text only: drawing a hand shape here would mean inventing what the sign
 * looks like (CLAUDE.md rule 2). Only flexbox and inline styles work inside ImageResponse.
 */
export function PreviewCard({ title, subtitle, system }: Props) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: COLOR.bg,
        color: COLOR.text,
      }}
    >
      <div style={{ display: 'flex', fontSize: 40, color: COLOR.primary }}>{SITE_NAME}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {system && (
          <div style={{ display: 'flex' }}>
            <div
              style={{
                display: 'flex',
                border: `4px solid ${SYSTEM_COLOR[system]}`,
                color: SYSTEM_COLOR[system],
                borderRadius: 12,
                padding: '6px 20px',
                fontSize: 36,
              }}
            >
              {SYSTEM_INFO[system].name}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', fontSize: title.length > 24 ? 72 : 112, lineHeight: 1.1 }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 36, color: COLOR.muted }}>{subtitle}</div>
      </div>
    </div>
  );
}
