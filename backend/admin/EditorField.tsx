import { useState, type DragEvent } from "react";
import { CloseIcon } from "../../src/components/ui/Icon";
import { ImageIcon, LinkIcon, PlusIcon, TrashIcon, UploadIcon, VideoIcon } from "./AdminIcons";

export type FieldOptions = {
  multiline?: boolean;
  hint?: string;
  media?: "image" | "video";
  required?: boolean;
  placeholder?: string;
  choices?: string[];
  tags?: boolean;
  wide?: boolean;
};

type Props = {
  name: string;
  label: string;
  value: string | string[];
  options: FieldOptions;
  locked: boolean;
  uploading: boolean;
  error?: string;
  onChange: (value: string | string[]) => void;
  onUpload: (file?: File) => void;
};

export function EditorField({ name, label, value, options, locked, uploading, error, onChange, onUpload }: Props) {
  const id = `field-${name}`;
  const text = Array.isArray(value) ? value.join("\n") : value;
  const listValue = Array.isArray(value) ? value : [];
  const [dragging, setDragging] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const description = [options.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { disabled: locked, "aria-invalid": !!error, "aria-describedby": description, "aria-required": options.required || undefined };

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (locked) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onUpload(file);
  }

  function addTag() {
    const trimmed = tagDraft.trim();
    if (!trimmed || locked) return;
    const next = [...listValue.filter((item) => item.trim().length > 0), trimmed];
    onChange(next);
    setTagDraft("");
  }

  function removeTag(index: number) {
    if (locked) return;
    onChange(listValue.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div className={`field ${options.multiline || options.media || options.wide || options.tags || options.choices ? "wide" : ""} ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>
        {label}
        {options.required && <span className="required-mark" aria-hidden="true"> *</span>}
      </label>

      {options.media ? (
        <>
          <div
            className={`media-picker ${text ? "has-media" : ""} ${dragging ? "is-dragging" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              if (!locked) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            {text && options.media === "image" && /^(https:\/\/|\/media\/)/i.test(text) ? (
              <img src={text} alt="Current media" />
            ) : (
              <div className="media-picker-icon" aria-hidden="true">
                {options.media === "image" ? <ImageIcon /> : <VideoIcon />}
              </div>
            )}

            <div className="media-picker-copy">
              <strong>
                {uploading
                  ? "Uploading file..."
                  : text
                    ? options.media === "image"
                      ? "Image ready"
                      : "MP4 video ready"
                    : options.media === "image"
                      ? "Drop an image here or browse"
                      : "Drop an MP4 video here or browse"}
              </strong>
              <small>
                {options.media === "image"
                  ? "JPG, PNG or WebP · up to 10 MB"
                  : "MP4 format · up to 100 MB"}
              </small>
              <div className="media-actions">
                <label className="upload" htmlFor={id}>
                  <UploadIcon />
                  <span>{uploading ? "Uploading..." : text ? "Replace file" : "Choose file"}</span>
                  <input
                    {...shared}
                    id={id}
                    type="file"
                    accept={options.media === "image" ? "image/jpeg,image/png,image/webp" : "video/mp4"}
                    aria-label={`Upload ${label}`}
                    onChange={(event) => {
                      onUpload(event.currentTarget.files?.[0]);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
                {text && (
                  <button type="button" className="text-button danger-text" disabled={locked} onClick={() => onChange("")}>
                    <TrashIcon /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <details className="media-link">
            <summary>
              <LinkIcon /> Or paste {options.media === "image" ? "an image" : "a video"} URL
            </summary>
            <label className="sr-only" htmlFor={`${id}-url`}>{label} URL</label>
            <input
              {...shared}
              id={`${id}-url`}
              inputMode="url"
              value={text}
              placeholder="https://..."
              onChange={(event) => onChange(event.currentTarget.value)}
            />
          </details>
        </>
      ) : options.tags ? (
        <div className="tag-builder">
          {listValue.some((item) => item.trim().length > 0) && (
            <ul className="tag-list" aria-label={label}>
              {listValue.map((item, index) =>
                item.trim() ? (
                  <li key={`${index}-${item}`}>
                    <span>{item}</span>
                    <button
                      type="button"
                      disabled={locked}
                      aria-label={`Remove ${item}`}
                      onClick={() => removeTag(index)}
                    >
                      <CloseIcon />
                    </button>
                  </li>
                ) : null,
              )}
            </ul>
          )}
          <div className="tag-input-row">
            <input
              id={id}
              disabled={locked}
              value={tagDraft}
              placeholder={options.placeholder || "e.g. 4-star accommodation"}
              aria-describedby={description}
              onChange={(event) => setTagDraft(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag();
                }
              }}
            />
            <button type="button" className="secondary-btn" disabled={locked || !tagDraft.trim()} onClick={addTag}>
              <PlusIcon /> Add
            </button>
          </div>
        </div>
      ) : options.multiline ? (
        <textarea
          {...shared}
          id={id}
          rows={name === "description" ? 4 : 3}
          value={text}
          placeholder={options.placeholder}
          onChange={(event) => onChange(name === "inclusions" ? event.currentTarget.value.split("\n") : event.currentTarget.value)}
        />
      ) : (
        <>
          {options.choices && options.choices.length > 0 && (
            <div className="choice-pills" role="group" aria-label={`Suggested ${label.toLowerCase()}`}>
              {options.choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  disabled={locked}
                  className={text.trim().toLowerCase() === choice.toLowerCase() ? "active" : ""}
                  onClick={() => onChange(choice)}
                >
                  {choice}
                </button>
              ))}
            </div>
          )}
          <input
            {...shared}
            id={id}
            value={text}
            placeholder={options.placeholder}
            list={options.choices ? `${id}-choices` : undefined}
            onChange={(event) => onChange(event.currentTarget.value)}
          />
          {options.choices && (
            <datalist id={`${id}-choices`}>
              {options.choices.map((choice) => (
                <option key={choice} value={choice} />
              ))}
            </datalist>
          )}
        </>
      )}

      {options.hint && <small id={`${id}-hint`}>{options.hint}</small>}
      {error && <small id={`${id}-error`} className="field-error" role="alert">{error}</small>}
    </div>
  );
}
