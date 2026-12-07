import { useLayoutEffect, useRef, useState } from "react";
import type { TravelFilm, TravelPackage } from "../../src/types/travel";
import { getInstagramEmbed } from "../../src/utils/instagram";
import { getVideoSource } from "../../src/utils/videoSource";
import { Arrow } from "../../src/components/ui/Icon";
import { InstagramEmbed } from "../../src/components/ui/InstagramEmbed";
import { ImageIcon } from "./AdminIcons";
import { preparePackageDraft } from "./packageDraft";

type Props = {
  item: TravelPackage | TravelFilm;
  locked: boolean;
  uploading: boolean;
  errors: Record<string, string>;
  onChange: (key: string, value: string | string[]) => void;
  onUpload: (file?: File) => void;
};

function CardTitle({
  value,
  disabled,
  error,
  onChange,
}: {
  value: string;
  disabled: boolean;
  error?: string;
  onChange: (value: string) => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const resize = () => {
      if (!input.current) return;
      input.current.style.height = "auto";
      input.current.style.height = `${input.current.scrollHeight + 2}px`;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [value]);

  return (
    <textarea
      ref={input}
      className="card-title-input"
      rows={1}
      value={value}
      placeholder="Package name"
      aria-label="Edit package name on preview card"
      aria-invalid={!!error}
      disabled={disabled}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}

export function ContentPreview({ item, locked, uploading, errors, onChange, onUpload }: Props) {
  const [previewTab, setPreviewTab] = useState<"card" | "modal">("card");
  const packageItem = "destination" in item;
  const image = packageItem ? item.image : item.poster;
  const safeImage = /^(https:\/\/|\/media\/)/i.test(image || "");
  const embed = !packageItem && getVideoSource(item) === "instagram" ? getInstagramEmbed(item.instagramUrl) : null;
  const uploaded = !packageItem && getVideoSource(item) === "upload" && /^(https:\/\/|\/media\/)/i.test(item.src || "");
  const inclusions = packageItem ? item.inclusions || [] : [];
  const preparedPackage = packageItem ? preparePackageDraft(item) : null;

  return (
    <aside className="live-preview" aria-label="Live content preview">
      <div className="live-preview-heading">
        <div>
          <strong>Live website preview</strong>
          <span>
            {packageItem
              ? previewTab === "card"
                ? "Matches homepage carousel · click card to edit directly"
                : "Matches customer enquiry modal"
              : "Matches “Jumbo, in motion” story card"}
          </span>
        </div>

        {packageItem && (
          <div className="preview-tabs" role="tablist" aria-label="Preview mode">
            <button
              type="button"
              role="tab"
              aria-selected={previewTab === "card"}
              className={previewTab === "card" ? "active" : ""}
              onClick={() => setPreviewTab("card")}
            >
              Card
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={previewTab === "modal"}
              className={previewTab === "modal" ? "active" : ""}
              onClick={() => setPreviewTab("modal")}
            >
              Enquiry view
            </button>
          </div>
        )}
      </div>

      {packageItem ? (
        previewTab === "card" ? (
          <article className="live-package-card">
            <div className={`live-package-photo ${errors.image ? "has-error" : ""}`}>
              {safeImage ? (
                <img src={image} alt="Package cover" />
              ) : (
                <div className="empty-cover">
                  <ImageIcon />
                  <strong>Add a cover image</strong>
                  <span>Click here or drop a photo on the left</span>
                </div>
              )}
              <input
                className="card-image-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={locked}
                aria-label="Upload cover image from preview card"
                onChange={(event) => {
                  onUpload(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
              <input
                className="card-badge-input"
                aria-label="Edit card badge on preview"
                disabled={locked}
                value={item.badge}
                placeholder={item.category || "Holiday package"}
                maxLength={100}
                style={{ width: `${Math.min(35, Math.max(14, (item.badge || item.category || "Holiday package").length + 5))}ch` }}
                onChange={(event) => onChange("badge", event.currentTarget.value)}
              />
              <span className="card-image-edit" aria-hidden="true">
                {uploading ? "Uploading..." : "Change image"} <Arrow />
              </span>
            </div>

            <div className="live-package-copy">
              <div className="live-package-meta">
                <label>
                  <span className="sr-only">Destination</span>
                  <input
                    value={item.destination}
                    placeholder="Destination"
                    disabled={locked}
                    aria-invalid={!!errors.destination}
                    onChange={(event) => onChange("destination", event.currentTarget.value)}
                  />
                </label>
                <label>
                  <span className="sr-only">Duration</span>
                  <input
                    value={item.duration}
                    placeholder="e.g. 5 nights / 6 days"
                    disabled={locked}
                    aria-invalid={!!errors.duration}
                    onChange={(event) => onChange("duration", event.currentTarget.value)}
                  />
                </label>
              </div>

              <CardTitle
                value={item.title}
                disabled={locked}
                error={errors.title}
                onChange={(value) => onChange("title", value)}
              />

              <div className="live-package-chips" aria-label="Quick inclusions">
                {[0, 1].map((index) => (
                  <input
                    key={index}
                    aria-label={`Quick inclusion ${index + 1}`}
                    value={inclusions[index] || ""}
                    disabled={locked}
                    placeholder="Add inclusion"
                    style={{ width: `${Math.min(34, Math.max(14, (inclusions[index]?.length || 0) + 3))}ch` }}
                    onChange={(event) => {
                      const next = [...inclusions];
                      next[index] = event.currentTarget.value;
                      onChange("inclusions", next);
                    }}
                  />
                ))}
              </div>

              <div className="live-package-bottom">
                <label>
                  <span className="sr-only">Price</span>
                  <input
                    aria-label="Edit price on preview"
                    value={item.price || ""}
                    placeholder="Ask for current details"
                    disabled={locked}
                    onChange={(event) => onChange("price", event.currentTarget.value)}
                  />
                </label>
                <span className="preview-enquire">
                  Enquire now <Arrow />
                </span>
              </div>
            </div>
          </article>
        ) : (
          <article className="live-modal-preview">
            <div className="live-modal-photo">
              {safeImage ? (
                <img src={image} alt="Package summary cover" />
              ) : (
                <div className="empty-cover">
                  <ImageIcon />
                  <strong>No cover image yet</strong>
                </div>
              )}
              <span className="live-modal-badge">{preparedPackage?.badge}</span>
            </div>
            <div className="live-modal-body">
              <div className="live-modal-eyebrow">
                <span />
                YOUR NEXT JOURNEY
              </div>
              <h3>{item.title || "Untitled package"}</h3>
              <p className="live-modal-meta">
                {item.destination || "Destination"} · {item.duration || "Duration"}
              </p>
              {item.price && <strong className="live-modal-price">{item.price}</strong>}
              <p className="live-modal-desc">
                {item.description || "Your trip description will appear here."}
              </p>
              {item.variants && <p className="live-modal-variants">{item.variants}</p>}
              {preparedPackage?.inclusions && preparedPackage.inclusions.length > 0 && (
                <ul className="live-modal-inclusions">
                  {preparedPackage.inclusions.map((inc, index) => (
                    <li key={`${index}-${inc}`}>{inc}</li>
                  ))}
                </ul>
              )}
              <p className="live-modal-context">{preparedPackage?.context}</p>
            </div>
          </article>
        )
      ) : (
        <div className={`live-story-card${embed ? " instagram-story" : uploaded ? " uploaded-story" : ""}`}>
          {embed ? (
            <InstagramEmbed url={item.instagramUrl || ""} title="Instagram story preview" />
          ) : uploaded ? (
            <>
              <video controls playsInline preload="metadata" src={item.src} poster={safeImage ? image : undefined} />
              <div className="live-story-shade" />
              <div className="live-story-overlay">
                <small>{item.location || "Destination"}</small>
                <h3>{item.title || "Story title"}</h3>
                <p>{item.subtitle || "Your caption appears here."}</p>
              </div>
            </>
          ) : safeImage ? (
            <>
              <img src={image} alt="Story cover" />
              <div className="live-story-shade" />
              <div className="live-story-overlay">
                <small>{item.location || "Destination"}</small>
                <h3>{item.title || "Story title"}</h3>
                <p>{item.subtitle || "Your caption appears here."}</p>
              </div>
            </>
          ) : (
            <div className="empty-cover story-empty">
              <ImageIcon />
              <strong>Your story appears here</strong>
              <span>Add a reel link, MP4 video, or portrait image on the left.</span>
            </div>
          )}
        </div>
      )}

      <p className="preview-draft-note">
        Private preview — changes are not live until you click Publish.
      </p>
    </aside>
  );
}
