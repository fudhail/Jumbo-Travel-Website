import { useLayoutEffect, useRef } from "react";
import type { TravelFilm, TravelPackage } from "../../src/types/travel";
import { getInstagramEmbed } from "../../src/utils/instagram";
import { getVideoSource } from "../../src/utils/videoSource";
import { Arrow } from "../../src/components/ui/Icon";
import { InstagramEmbed } from "../../src/components/ui/InstagramEmbed";

type Props = {
  item: TravelPackage | TravelFilm;
  locked: boolean;
  uploading: boolean;
  errors: Record<string, string>;
  onChange: (key: string, value: string | string[]) => void;
  onUpload: (file?: File) => void;
};

function CardTitle({ value, disabled, error, onChange }: { value: string; disabled: boolean; error?: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const resize = () => {
      if (!input.current) return;
      input.current.style.height = 'auto';
      input.current.style.height = `${input.current.scrollHeight + 2}px`;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [value]);
  return <>
    <textarea ref={input} id="field-title" className="card-title-input" rows={1} value={value} placeholder="Package name" aria-label="Package name" aria-required="true"
      aria-invalid={!!error} aria-describedby={error ? 'preview-title-error' : undefined} disabled={disabled} onChange={event => onChange(event.currentTarget.value)} />
    {error && <small id="preview-title-error" className="field-error">{error}</small>}
  </>;
}

export function ContentPreview({ item, locked, uploading, errors, onChange, onUpload }: Props) {
  const packageItem = 'destination' in item;
  const image = packageItem ? item.image : item.poster;
  const safeImage = /^(https:\/\/|\/media\/)/i.test(image || '');
  const embed = !packageItem && getVideoSource(item) === 'instagram' ? getInstagramEmbed(item.instagramUrl) : null;
  const uploaded = !packageItem && getVideoSource(item) === 'upload' && /^(https:\/\/|\/media\/)/i.test(item.src || '');
  const inclusions = packageItem ? item.inclusions || [] : [];

  return <section className="live-preview" aria-label="Live content preview">
    <div className="live-preview-heading"><strong>Live preview</strong><span>{packageItem ? 'Click the image or text to edit.' : 'Updates as you edit the fields below.'}</span></div>
    {packageItem ? <article className="live-package-card">
      <div className={`live-package-photo ${errors.image ? 'has-error' : ''}`}>
        {safeImage ? <img src={image} alt="Package cover" /> : <div className="empty-cover"><strong>Add a cover image</strong><span>JPG, PNG or WebP · up to 10 MB</span></div>}
        <input id="field-image" className="card-image-upload" type="file" accept="image/jpeg,image/png,image/webp" disabled={locked} aria-label="Choose package cover image"
          aria-required="true" aria-invalid={!!errors.image} onChange={event => { onUpload(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
        <input id="field-badge" className="card-badge-input" aria-label="Card badge" disabled={locked} value={item.badge} placeholder={item.category || 'Holiday package'} maxLength={100}
          style={{ width: `${Math.min(35, Math.max(14, (item.badge || item.category || 'Holiday package').length + 5))}ch` }}
          onChange={event => onChange('badge', event.currentTarget.value)} />
        <span className="card-image-edit" aria-hidden="true">{uploading ? 'Uploading...' : 'Change image'} <Arrow /></span>
      </div>
      {errors.image && <small className="field-error card-image-error">{errors.image}</small>}
      <div className="live-package-copy">
        <div className="live-package-meta">
          <label><span className="sr-only">Destination</span><input id="field-destination" value={item.destination} placeholder="Destination" disabled={locked} aria-required="true" aria-invalid={!!errors.destination} onChange={event => onChange('destination', event.currentTarget.value)} />{errors.destination && <small className="field-error">{errors.destination}</small>}</label>
          <label><span className="sr-only">Duration</span><input id="field-duration" value={item.duration} placeholder="e.g. 5 nights / 6 days" disabled={locked} aria-required="true" aria-invalid={!!errors.duration} onChange={event => onChange('duration', event.currentTarget.value)} />{errors.duration && <small className="field-error">{errors.duration}</small>}</label>
        </div>
        <CardTitle value={item.title} disabled={locked} error={errors.title} onChange={value => onChange('title', value)} />
        <div className="live-package-chips" aria-label="Package inclusions">
          {[0, 1].map(index => <input key={index} aria-label={`Inclusion ${index + 1}`} value={inclusions[index] || ''} disabled={locked} placeholder="Add inclusion"
            style={{ width: `${Math.min(34, Math.max(14, (inclusions[index]?.length || 0) + 3))}ch` }}
            onChange={event => { const next = [...inclusions]; next[index] = event.currentTarget.value; onChange('inclusions', next); }} />)}
        </div>
        <div className="live-package-bottom"><label><span className="sr-only">Price</span><input id="field-price" aria-label="Package price" value={item.price || ''} placeholder="Ask for current details" disabled={locked} onChange={event => onChange('price', event.currentTarget.value)} /></label>
          <span className="preview-enquire">Enquire now <Arrow /></span>
        </div>
      </div>
    </article> : <div className={`live-story-card${embed ? ' instagram-story' : ''}`}>
      {embed ? <InstagramEmbed url={item.instagramUrl || ''} title="Instagram story preview" />
        : uploaded ? <video controls playsInline preload="metadata" src={item.src} poster={safeImage ? image : undefined} />
          : safeImage ? <img src={image} alt="Story cover" /> : <div className="empty-cover"><strong>Your story appears here</strong><span>Add a reel link, video or image below.</span></div>}
      {!embed && <div><small>{item.location || 'Destination'}</small><h3>{item.title || 'Story title'}</h3><p>{item.subtitle || 'Your caption appears here.'}</p></div>}
    </div>}
    {packageItem && <details className="media-link card-cover-link"><summary>Or use an image link</summary><label className="sr-only" htmlFor="card-image-url">Cover image URL</label><input id="card-image-url" inputMode="url" disabled={locked} value={item.image} placeholder="https://..." onChange={event => onChange('image', event.currentTarget.value)} /></details>}
    <p className="preview-draft-note">Preview only. Save a draft or publish when ready.</p>
  </section>;
}
