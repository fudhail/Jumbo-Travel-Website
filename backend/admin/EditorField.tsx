export type FieldOptions = {
  multiline?: boolean;
  hint?: string;
  media?: "image" | "video";
  required?: boolean;
  placeholder?: string;
  choices?: string[];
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
  const description = [options.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { disabled: locked, "aria-invalid": !!error, "aria-describedby": description, "aria-required": options.required || undefined };
  return <div className={`field ${options.multiline || options.media || options.wide ? 'wide' : ''} ${error ? 'has-error' : ''}`}>
    <label htmlFor={id}>{label}{options.required && <span className="required-mark" aria-hidden="true"> *</span>}</label>
    {options.media ? <>
      <div className={`media-picker ${text ? 'has-media' : ''}`}>
        {text && options.media === 'image' && /^(https:\/\/|\/media\/)/i.test(text) && <img src={text} alt="Current image" />}
        <div className="media-picker-copy">
          <strong>{text ? options.media === 'image' ? 'Image added' : 'Video added' : options.media === 'image' ? 'Choose an image' : 'Choose a video'}</strong>
          <small>{options.media === 'image' ? 'JPG, PNG or WebP · up to 10 MB' : 'MP4 · up to 100 MB'}</small>
          <div className="media-actions">
            <label className="upload" htmlFor={id}>{uploading ? 'Uploading…' : text ? 'Replace file' : 'Choose file'}
              <input {...shared} id={id} type="file" accept={options.media === 'image' ? 'image/jpeg,image/png,image/webp' : 'video/mp4'}
                aria-label={`Upload ${label}`} onChange={event => { onUpload(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
            </label>
            {text && <button type="button" className="text-button" disabled={locked} onClick={() => onChange('')}>Remove</button>}
          </div>
        </div>
      </div>
      <details className="media-link"><summary>Or use {options.media === 'image' ? 'an image' : 'a video'} link</summary>
        <label className="sr-only" htmlFor={`${id}-url`}>{label} URL</label>
        <input {...shared} id={`${id}-url`} inputMode="url" value={text} placeholder="https://…" onChange={event => onChange(event.currentTarget.value)} />
      </details>
    </> : options.multiline ? <textarea {...shared} id={id} rows={name === 'description' ? 4 : 3} value={text} placeholder={options.placeholder}
      onChange={event => onChange(name === 'inclusions' ? event.currentTarget.value.split('\n') : event.currentTarget.value)} />
      : <><input {...shared} id={id} value={text} placeholder={options.placeholder} list={options.choices ? `${id}-choices` : undefined}
        onChange={event => onChange(event.currentTarget.value)} />
        {options.choices && <datalist id={`${id}-choices`}>{options.choices.map(choice => <option key={choice} value={choice} />)}</datalist>}</>}
    {options.hint && <small id={`${id}-hint`}>{options.hint}</small>}
    {error && <small id={`${id}-error`} className="field-error" role="alert">{error}</small>}
  </div>;
}
