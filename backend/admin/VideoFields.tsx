import type { ReactNode } from "react";
import type { TravelFilm } from "../../src/types/travel";
import { getVideoSource } from "../../src/utils/videoSource";
import type { VideoSource } from "../../src/utils/videoSource";
import type { FieldOptions } from "./EditorField";
type Props = {
  film: TravelFilm;
  locked: boolean;
  onSource: (source: VideoSource) => void;
  field: (key: string, label: string, options?: FieldOptions) => ReactNode;
};

export function VideoFields({ film, locked, onSource, field }: Props) {
  const mode = getVideoSource(film);
  return <>
    <fieldset className="content-source" disabled={locked}>
      <legend>Choose a story type</legend>
      <div className="source-options">
        {([['instagram', 'Instagram reel'], ['upload', 'Upload MP4'], ['image', 'Upload image']] as const).map(([value, label]) => (
          <button type="button" key={value} aria-pressed={mode === value} onClick={() => onSource(value)}>{label}</button>
        ))}
      </div>
      <p>{mode === 'instagram'
        ? 'Copy an individual reel link from Instagram. Its player includes Instagram controls; use an MP4 for video-only playback.'
        : mode === 'upload'
          ? 'Choose an MP4 and a cover image. Plays without the Instagram interface.'
          : 'Choose a portrait photo for the website’s story cards.'}</p>
    </fieldset>
    {mode === 'instagram' && field('instagramUrl', 'Instagram reel or post link', {
      required: true, wide: true, placeholder: 'https://www.instagram.com/reel/…',
      hint: 'Use Share, then Copy link on a reel. The account profile URL will not work here.',
    })}
    {mode === 'upload' && field('src', 'Video file or MP4 URL', { media: 'video', required: true })}
    {mode !== 'instagram' && field('poster', mode === 'image' ? 'Story image' : 'Video cover image', { media: 'image', required: true })}
    <section className="form-section video-details" aria-labelledby="story-details"><h3 id="story-details">Story details</h3>
      <div className="fields">
        {field('title', 'Story title', { required: true, placeholder: 'e.g. Winter in New York' })}
        {field('location', 'Destination', { required: true, placeholder: 'e.g. New York' })}
        {field('subtitle', 'Short caption', { required: true, wide: true, placeholder: 'A short description for this story' })}
      </div>
    </section>
    {mode !== 'image' && <details className="extra-details video-extra"><summary>Optional settings<span>{mode === 'instagram' ? 'Add a cover image' : 'Add video captions'}</span></summary>
      <div className="fields">{mode === 'instagram'
        ? field('poster', 'Cover image', { media: 'image', hint: 'Instagram already provides the reel image. This upload is optional.' })
        : field('captions', 'Video captions URL', { hint: 'An HTTPS .vtt file for accessible captions.', wide: true })}
      </div>
    </details>}
  </>;
}
