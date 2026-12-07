import { Eyebrow } from "../ui/Eyebrow";
import { Arrow, InstagramIcon } from "../ui/Icon";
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

        <div className="video-grid">
          {!loadError && !loading && films.map((film) => {
            const embed = getInstagramEmbed(film.instagramUrl);
            const playable = Boolean(embed || film.src);

            return (
              <article className={`film-card${embed ? ' instagram-card' : ''}`} key={film.id}>
                {embed ? (
                  <InstagramEmbed url={film.instagramUrl || ''} title={`${film.title} - Instagram reel`} lazy />
                ) : film.src ? (
                  <UploadedStory key={film.src} film={film} />
                ) : (
                  <>
                    <img src={film.poster} alt="" loading="lazy" />
                    <div className="film-shade" />
                  </>
                )}

                {!playable && (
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
          <p role="status">Loading travel films…</p>
        ) : films.length === 0 ? (
          <p role="status">No travel films are available right now.</p>
        ) : null}

      </div>
    </section>
  );
}
