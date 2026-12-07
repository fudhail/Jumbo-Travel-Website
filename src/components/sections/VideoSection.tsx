import { useEffect, useRef, useState } from "react";
import { LoadingCards } from "../ui/LoadingCards";
import { Eyebrow } from "../ui/Eyebrow";
import { Arrow, InstagramIcon, CloseIcon } from "../ui/Icon";
import { INSTAGRAM, INSTAGRAM_HANDLE } from "../../config/site";
import type { TravelFilm } from "../../types/travel";
import { getInstagramEmbed } from "../../utils/instagram";
import { UploadedStory } from "./UploadedStory";
import { InstagramEmbed } from "../ui/InstagramEmbed";

export function VideoSection({ films, loading, loadError }: {
  films: TravelFilm[];
  loading: boolean;
  loadError: string;
}) {
  const [preview, setPreview] = useState<TravelFilm | null>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (preview && !previewDialog.current?.open) previewDialog.current?.showModal();
  }, [preview]);

  return (
    <section className="video-section" id="films" aria-labelledby="films-heading" tabIndex={-1}>
      <div className="shell">
        <div className="section-heading">
          <div>
            <Eyebrow>JUMBO, IN MOTION</Eyebrow>
            <h2 id="films-heading">
              A little travel
              <br />
              <em>inspiration. On repeat.</em>
            </h2>
          </div>
          <p>
            Destination highlights, holiday ideas and more from Jumbo Travel.
            Follow the journey on Instagram.
          </p>
        </div>

        <div className="social-row">
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
            <InstagramIcon /> {INSTAGRAM_HANDLE} <Arrow />
          </a>
          <span>Short stories. Big travel dreams.</span>
        </div>

        {loading && !loadError && <LoadingCards kind="films" />}
        <div className="video-grid">
          {!loadError && !loading && films.map((film) => {
            const embed = getInstagramEmbed(film.instagramUrl);
            const playable = Boolean(embed || film.src);

            return (
              <article className={`film-card${embed ? ' instagram-card' : film.src ? ' uploaded-card' : ''}`} key={film.id}>
                {embed ? (
                  <InstagramEmbed url={film.instagramUrl || ''} title={`${film.title} - Instagram reel`} lazy />
                ) : film.src ? (
                  <>
                    <UploadedStory key={film.src} film={film} />
                    <div className="film-shade" />
                  </>
                ) : (
                  <>
                    <img src={film.poster} alt="" loading="lazy" />
                    <div className="film-shade" />
                  </>
                )}

                {!playable && <button type="button" className="film-photo-trigger" aria-label={`View full image: ${film.title}`} onClick={() => setPreview(film)} />}
                {!embed && (
                  <div className="film-caption">
                    <span>{film.location}</span>
                    <h3>{film.title}</h3>
                    <p>{film.subtitle}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {loadError ? (
          <div role="status"><p>{loadError}</p><button type="button" className="button teal" onClick={() => window.location.reload()}>Try again</button></div>
        ) : loading ? (
          null
        ) : films.length === 0 ? (
          <p role="status">No travel films are available right now.</p>
        ) : null}

      </div>
      <dialog ref={previewDialog} className="story-preview" aria-labelledby="story-preview-title"
        onClose={() => setPreview(null)} onClick={event => { if (event.target === event.currentTarget) previewDialog.current?.close(); }}>
        {preview && <div>
          <button type="button" className="close-button" aria-label="Close story preview" onClick={() => previewDialog.current?.close()}><CloseIcon /></button>
          <img src={preview.poster} alt={preview.title} />
          <h3 id="story-preview-title">{preview.title}</h3>
          <p>{preview.subtitle}</p>
        </div>}
      </dialog>
    </section>
  );
}
