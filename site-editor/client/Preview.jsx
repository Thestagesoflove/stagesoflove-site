// The live preview beside the panel. It is an iframe of the real site (the site's
// responsive layout reacts to the viewport width, not a container), drawn at a
// fixed virtual width and scaled to fit the space the panel leaves.
//
// Parent -> frame: the page being edited, which section to outline.
// Frame -> parent: which section was clicked or hovered.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const PREVIEW_PATH = '/edit/preview';
const DESKTOP_WIDTH = 1440;
const PHONE = { width: 390, height: 780 };

export function PreviewHost({ pageId, page, site, selectedId, hoveredId, onSelect, onHover, mobile, mediaBaseUrl }) {
  const frame = useRef(null);
  const box = useRef(null);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => setReady(false), [pageId === 'site' ? 'home' : pageId]);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const msg = e.data;
      if (msg?.type === 'cwd-preview-ready') setReady(true);
      else if (msg?.type === 'cwd-preview-select') onSelect(msg.id);
      else if (msg?.type === 'cwd-preview-hover') onHover(msg.id);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onSelect, onHover]);

  const send = (message) => frame.current?.contentWindow?.postMessage(message, window.location.origin);

  // Changes show a moment after typing stops, so the frame is not rebuilt on every key.
  useEffect(() => {
    if (!ready || !page) return;
    const t = setTimeout(() => send({ type: 'cwd-preview-page', pageId, page, site, mediaBaseUrl }), 150);
    return () => clearTimeout(t);
  }, [ready, pageId, page, site, mediaBaseUrl]);

  useEffect(() => {
    if (ready) send({ type: 'cwd-preview-highlight', selectedId, hoveredId });
  }, [ready, selectedId, hoveredId]);

  useEffect(() => {
    if (ready && selectedId) send({ type: 'cwd-preview-scroll', id: selectedId });
  }, [ready, selectedId]);

  // On a phone the preview fills the screen at the phone's own width; otherwise
  // it is drawn at desktop (or phone) width and scaled down to fit.
  const onPhone = size.width > 0 && size.width <= 760;
  const framed = mobile && !onPhone;
  const virtual = onPhone
    ? { width: size.width }
    : framed
      ? PHONE
      : { width: DESKTOP_WIDTH };
  const scale = onPhone || !size.width || !size.height
    ? 1
    : Math.min(1, size.width / virtual.width, framed ? size.height / (PHONE.height + 56) : Infinity);
  const height = onPhone ? size.height : framed ? PHONE.height : size.height / scale;

  return (
    <div className="cwd-preview" ref={box}>
      <div
        className={`cwd-device${framed ? ' is-phone' : ''}`}
        style={{ width: virtual.width * scale, height: height * scale }}
      >
        <iframe
          ref={frame}
          src={`${PREVIEW_PATH}?page=${encodeURIComponent(pageId === 'site' ? 'home' : pageId)}`}
          title={framed ? 'Mobile preview of your site' : 'Preview of your site'}
          style={{ width: virtual.width, height, transform: `scale(${scale})` }}
        />
      </div>
    </div>
  );
}
