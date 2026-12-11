import type { Sign } from '@isyaread/content';

// Credits the video's maker by title, channel, and link (brief §4, content rule 6). Renders nothing when the
// source is unknown, since an empty credit says nothing true.
export function SourceCredit({ source, label = 'Sumber video' }: { source: Sign['source']; label?: string }) {
  if (source.title === null && source.channel === null) return null;
  const title = source.title ?? 'Video';
  return (
    <p className="text-sm text-muted">
      {label}:{' '}
      {source.url === null ? (
        title
      ) : (
        <a href={source.url} className="underline underline-offset-4">
          {title}
        </a>
      )}
      {source.channel !== null && <> oleh {source.channel}</>}
    </p>
  );
}
