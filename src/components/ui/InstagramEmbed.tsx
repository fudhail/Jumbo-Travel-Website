import { useEffect, useRef, useState } from "react";
import { getInstagramEmbed } from "../../utils/instagram";
import "./InstagramEmbed.css";

type InstagramClient = { Embeds: { process: () => void } };
const client = () => (window as typeof window & { instgrm?: InstagramClient }).instgrm;
let scriptReady: Promise<void> | undefined;

function loadInstagram() {
  if (client()) return Promise.resolve();
  if (scriptReady) return scriptReady;
  scriptReady = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.instagram.com/embed.js"]');
    const script = existing || document.createElement('script');
    const fail = () => {
      script.remove();
      reject(new Error('Instagram is unavailable.'));
    };
    script.addEventListener('load', () => client() ? resolve() : fail(), { once: true });
    script.addEventListener('error', fail, { once: true });
    if (!existing) { script.src = 'https://www.instagram.com/embed.js'; script.async = true; document.head.append(script); }
  }).catch(error => { scriptReady = undefined; throw error; });
  return scriptReady;
}

export function InstagramEmbed({ url, title, lazy = false }: { url: string; title: string; lazy?: boolean }) {
  const embedElement = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'ready' | 'error'>(lazy ? 'idle' : 'loading');
  const embed = getInstagramEmbed(url);
  const permalink = embed?.replace(/embed\/$/, '') || '';

  useEffect(() => {
    const container = host.current;
    if (!container || !permalink) return;
    let disposed = false;
    let stopEmbed: (() => void) | undefined;
    let visibility: IntersectionObserver | undefined;

    function startEmbed() {
      if (!container || disposed) return;
      setPhase('loading');
      const blockquote = document.createElement('blockquote');
      blockquote.className = 'instagram-media';
      blockquote.setAttribute('data-instgrm-permalink', permalink);
      blockquote.setAttribute('data-instgrm-version', '14');
      const link = document.createElement('a');
      link.href = permalink;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'View reel on Instagram';
      blockquote.append(link);
      container.replaceChildren(blockquote);

      const observer = new MutationObserver(() => {
        if (!disposed && container.querySelector('iframe')) {
          setPhase('ready');
          window.clearTimeout(timeout);
        }
      });
      const timeout = window.setTimeout(() => setPhase('error'), 12000);
      observer.observe(container, { childList: true, subtree: true });
      stopEmbed = () => {
        observer.disconnect();
        window.clearTimeout(timeout);
        container.replaceChildren();
      };
      void loadInstagram().then(() => {
        if (!disposed) client()?.Embeds.process();
      }).catch(() => {
        if (!disposed) {
          stopEmbed?.();
          setPhase('error');
        }
      });
    }

    if (lazy && embedElement.current && typeof IntersectionObserver !== 'undefined') {
      setPhase('idle');
      visibility = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        visibility?.disconnect();
        startEmbed();
      }, { rootMargin: '240px' });
      visibility.observe(embedElement.current);
    } else {
      startEmbed();
    }

    return () => {
      disposed = true;
      visibility?.disconnect();
      stopEmbed?.();
    };
  }, [lazy, permalink]);

  if (!permalink) return <p className="instagram-embed-fallback">Add an individual public Instagram reel or post link.</p>;
  return <div ref={embedElement} className="instagram-embed" role="group" aria-label={title}>
    <div ref={host} className="instagram-embed-frame" tabIndex={0} aria-label="Instagram player" />
    {phase === 'idle' && <p className="instagram-embed-fallback"><a href={permalink} target="_blank" rel="noopener noreferrer">View reel on Instagram</a></p>}
    {phase === 'loading' && <p className="instagram-embed-status" role="status">Loading Instagram reel...</p>}
    {phase === 'ready' && <p className="instagram-embed-fallback"><a href={permalink} target="_blank" rel="noopener noreferrer">Open reel on Instagram</a></p>}
    {phase === 'error' && <p className="instagram-embed-fallback">Instagram could not load here. <a href={permalink} target="_blank" rel="noopener noreferrer">Open this reel on Instagram</a></p>}
  </div>;
}
