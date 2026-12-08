import { useEffect, useRef, useState } from 'react';
import photos from './photos.json';

type Props = { file: keyof typeof photos; alt: string; sizes: string; eager?: boolean };
const delays = [1000, 3000, 8000];

export default function Photo(props: Props) {
  return <PhotoImage key={props.file} {...props}/>;
}

function PhotoImage({ file, alt, sizes, eager = false }: Props) {
  const photo = photos[file];
  const image = useRef<HTMLImageElement>(null);
  const [nearby, setNearby] = useState(eager);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (nearby || !image.current || !('IntersectionObserver' in window)) return;
    // Load before scrolling reaches the photo.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNearby(true); observer.disconnect(); }
    }, { rootMargin: '900px 0px' });
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [nearby]);

  useEffect(() => {
    if (!failed) return;
    const retry = () => { setFailed(false); setAttempt(value => value + 1); };
    // Wait offline; cap retries while online to avoid a request loop.
    const timer = navigator.onLine && attempt < delays.length
      ? window.setTimeout(retry, delays[attempt]) : undefined;
    window.addEventListener('online', retry, { once: true });
    return () => { window.clearTimeout(timer); window.removeEventListener('online', retry); };
  }, [failed, attempt]);

  const url = (path: string) => `${import.meta.env.BASE_URL}${path}${attempt ? `${path.includes('?') ? '&' : '?'}retry=${attempt}` : ''}`;
  // Personal portraits remain SVG; approved outfit photos use responsive WebP.
  return <picture style={{ display: 'contents' }}>
    {attempt % 2 === 0 && <source type={photo.variants[0]?.file.endsWith('.webp') ? 'image/webp' : 'image/svg+xml'} srcSet={photo.variants.map(item => `${url(item.file)} ${item.width}w`).join(', ')} sizes={sizes}/>}
    <img key={attempt} ref={image} src={url(photo.fallback)} alt={alt} width={photo.width} height={photo.height}
      loading={nearby ? 'eager' : 'lazy'} decoding="async" onLoad={() => setFailed(false)} onError={() => setFailed(true)}/>
  </picture>;
}
