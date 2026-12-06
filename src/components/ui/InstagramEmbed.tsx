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
    script.addEventListener('load', () => client() ? resolve() : reject(new Error('Instagram is unavailable.')), { once: true });
    script.addEventListener('error', () => reject(new Error('Instagram is unavailable.')), { once: true });
    if (!existing) { script.src = 'https://www.instagram.com/embed.js'; script.async = true; document.head.append(script); }
  }).catch(error => { scriptReady = undefined; throw error; });
  return scriptReady;
}

export function InstagramEmbed({ url, title }: { url: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const embed = getInstagramEmbed(url);
  const permalink = embed?.replace(/embed\/$/, '') || '';

  useEffect(() => {
    const container = host.current;
    if (!container || !permalink) return;
    let disposed = false;
    setPhase('loading');
    const blockquote = document.createElement('blockquote');
    blockquote.className = 'instagram-media';
    blockquote.setAttribute('data-instgrm-permalink', permalink);
    blockquote.setAttribute('data-instgrm-version', '14');
    const link = document.createElement('a');
    link.href = permalink; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'View reel on Instagram';
    blockquote.append(link);
    container.replaceChildren(blockquote);
    const timeout = window.setTimeout(() => { if (!disposed && !container.querySelector('iframe')) setPhase('error'); }, 12000);
    const observer = new MutationObserver(() => {
      if (!disposed && container.querySelector('iframe')) { setPhase('ready'); window.clearTimeout(timeout); }
    });
    observer.observe(container, { childList: true, subtree: true });
    void loadInstagram().then(() => { if (!disposed) client()?.Embeds.process(); }).catch(() => { if (!disposed) setPhase('error'); });
    return () => { disposed = true; observer.disconnect(); window.clearTimeout(timeout); container.replaceChildren(); };
  }, [permalink]);

  if (!permalink) return <p className="instagram-embed-fallback">Add an individual public Instagram reel or post link.</p>;
  return <div className="instagram-embed" aria-label={title}>
    <div ref={host} className="instagram-embed-frame" />
    {phase === 'loading' && <p className="instagram-embed-status" role="status">Loading Instagram reel...</p>}
    {phase === 'error' && <p className="instagram-embed-fallback">Instagram could not load here. <a href={permalink} target="_blank" rel="noopener noreferrer">Open this reel on Instagram</a></p>}
  </div>;
}
