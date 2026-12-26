import type { VideoFeedMode } from '../../src/types/travel';

const VIDEO_FEED_OPTIONS: ReadonlyArray<{ value: VideoFeedMode; label: string; description: string }> = [
  { value: 'api', label: 'Instagram API', description: 'Latest reels from Jumbo Travel' },
  { value: 'upload', label: 'Uploads', description: 'Staff videos and photo stories' },
  { value: 'both', label: 'Both', description: 'Reels followed by staff stories' },
];

export function VideoFeedSettings({ videoFeedMode, savingVideoFeedMode, apiConfigured, changeVideoFeedMode }: {
  videoFeedMode: VideoFeedMode; savingVideoFeedMode: boolean; apiConfigured: boolean; changeVideoFeedMode: (mode: VideoFeedMode) => Promise<void>;
}) {
  return (
<section className="video-feed-setting library" aria-labelledby="video-feed-heading">
              <div className="library-head">
                <div>
                  <h2 id="video-feed-heading">Website story source</h2>
                  <p>Choose what appears in the Stories section. This setting applies immediately.</p>
                </div>
              </div>
              <fieldset className="content-source video-feed-options" disabled={savingVideoFeedMode}>
                <legend className="sr-only">Choose the public video source</legend>
                <div className="source-options" role="group" aria-label="Website story source">
                  {VIDEO_FEED_OPTIONS.map(({ value, label, description }) => (
                    <button
                      type="button"
                      key={value}
                      className="source-card"
                      aria-pressed={videoFeedMode === value}
                      onClick={() => void changeVideoFeedMode(value)}
                    >
                      <strong>{label}</strong>
                      <small>{description}</small>
                    </button>
                  ))}
                </div>
              </fieldset>
              {!apiConfigured && (
                <p className="source-helper" role="status">
                  Connect Meta Instagram or the optional InstagAPI fallback in Integrations. Published staff stories remain available.
                </p>
              )}
              {savingVideoFeedMode && <p role="status">Saving video source...</p>}
            </section>
  );
}
