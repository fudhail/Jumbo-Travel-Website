import type { ReactNode } from "react";
import type { TravelFilm } from "../../src/types/travel";
import { getVideoSource } from "../../src/utils/videoSource";
import type { VideoSource } from "../../src/utils/videoSource";
import type { FieldOptions } from "./EditorField";
import { ImageIcon, VideoIcon } from "./AdminIcons";

type Props = {
  film: TravelFilm;
  locked: boolean;
  onSource: (source: VideoSource) => void;
  field: (key: string, label: string, options?: FieldOptions) => ReactNode;
};

const sources: ReadonlyArray<{ value: VideoSource; label: string; desc: string; icon: ReactNode }> = [
  { value: "upload", label: "Upload MP4", desc: "Direct silent-loop video", icon: <VideoIcon /> },
  { value: "image", label: "Photo story", desc: "Portrait image card", icon: <ImageIcon /> },
];

export function VideoFields({ film, locked, onSource, field }: Props) {
  const mode = getVideoSource(film);

  return (
    <>
      <section className="form-section" aria-labelledby="story-source-heading">
        <h3 id="story-source-heading">Story format</h3>
        <p>Choose how this story is presented in the “Jumbo, in motion” section.</p>
        <fieldset className="content-source" disabled={locked}>
          <legend className="sr-only">Choose a story type</legend>
          <div className="source-options">
            {sources.map(({ value, label, desc, icon }) => (
              <button
                type="button"
                key={value}
                className="source-card"
                aria-pressed={mode === value}
                onClick={() => onSource(value)}
              >
                <span className="source-card-icon">{icon}</span>
                <strong>{label}</strong>
                <small>{desc}</small>
              </button>
            ))}
          </div>
          <p className="source-helper">
            {mode === "instagram"
              ? "This older story uses an Instagram link. Choose Upload MP4 or Photo story to replace it."
              : mode === "upload"
                ? "Upload an MP4 and cover image. Videos loop silently with custom playback controls."
                : "Upload a portrait photo (9:16 recommended) for the website's travel story cards."}
          </p>
        </fieldset>

        <div className="fields source-media-fields">
          {mode === "upload" && field("src", "Video file or MP4 URL", { media: "video", required: true })}
          {mode !== "instagram" &&
            field("poster", mode === "image" ? "Story image" : "Video cover image", { media: "image", required: true })}
        </div>
      </section>

      <section className="form-section video-details" aria-labelledby="story-details">
        <h3 id="story-details">Story details</h3>
        <p>Shown over your video or image.</p>
        <div className="fields">
          {field("title", "Story title", { required: true, placeholder: "e.g. Winter in New York" })}
          {field("location", "Destination", { required: true, placeholder: "e.g. New York" })}
          {field("subtitle", "Short caption", { required: true, wide: true, placeholder: "A short description for this story" })}
        </div>
      </section>

      {mode === "upload" && (
        <details className="extra-details video-extra">
          <summary>Optional settings<span>Add accessible WebVTT captions</span></summary>
          <div className="fields">{field("captions", "Video captions URL", { hint: "An HTTPS .vtt file for accessible captions.", wide: true })}</div>
        </details>
      )}
    </>
  );
}
