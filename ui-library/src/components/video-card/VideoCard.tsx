'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { Dialog } from '../dialog/Dialog';
import './VideoCard.css';

export type VideoCardProps = {
  /** What people learn from it, such as "Follow an import". */
  title: string;
  /** A still from the video. Keep it in the app: it shows before the person presses play. */
  poster: string;
  /** How long it is, such as "1:20". */
  length?: string;
  /**
   * A file, or the address that a video service gives for an embed. It loads after the press.
   * When the captions come from another address, both files must allow the app (CORS).
   */
  video:
    | { file: string; captions?: { file: string; language: string; label: string } }
    | { embed: string };
};

/** Chromium gives the page no key while the focus is in its own player controls, but it tells this. */
type Watcher = EventTarget & { destroy: () => void };
type Watching = { CloseWatcher?: new () => Watcher };

function Player({
  title,
  video,
  onClose,
}: Pick<VideoCardProps, 'title' | 'video'> & { onClose: () => void }) {
  const [tries, setTries] = useState(0);
  const [hasFailed, setFailed] = useState(false);
  const retry = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const { CloseWatcher } = window as unknown as Watching;
    if (!CloseWatcher) return;
    let watcher: Watcher;
    const watch = () => {
      watcher = new CloseWatcher();
      watcher.addEventListener('close', () => {
        if (document.fullscreenElement) watch();
        else onClose();
      });
    };
    watch();
    return () => watcher.destroy();
  }, [onClose]);
  useEffect(() => {
    if (hasFailed) retry.current!.querySelector('button')!.focus();
    else if (tries) player.current!.focus();
  }, [hasFailed, tries]);
  if ('embed' in video) {
    return (
      <iframe
        className="part-video"
        src={video.embed}
        title={title}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        // oxlint-disable-next-line react/iframe-missing-sandbox -- A video service needs both, and it is another origin.
        sandbox="allow-scripts allow-same-origin allow-popups allow-presentation allow-forms"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  if (hasFailed) {
    return (
      <div ref={retry} className="part-video part-video-failed">
        <Problem>The video did not load.</Problem>
        <Button
          quiet
          onClick={() => {
            setFailed(false);
            setTries(tries + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  const { file, captions } = video;
  const isFar = captions && new URL(captions.file, location.href).origin !== location.origin;
  return (
    // oxlint-disable-next-line jsx-a11y/media-has-caption -- The app gives the captions, when there is speech.
    <video
      key={tries}
      ref={player}
      className="part-video"
      crossOrigin={isFar ? 'anonymous' : undefined}
      src={file}
      aria-label={title}
      controls
      autoPlay
      playsInline
      onError={() => setFailed(true)}
    >
      {captions && (
        <track
          kind="captions"
          src={captions.file}
          srcLang={captions.language}
          label={captions.label}
          default
        />
      )}
    </video>
  );
}

export function VideoCard({ title, poster, length, video }: VideoCardProps) {
  const [isOpen, setOpen] = useState(false);
  const close = useCallback(() => setOpen(!!document.fullscreenElement), []);
  return (
    <Dialog
      wide
      open={isOpen}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
      title={title}
      trigger={
        <button type="button" className="part-box part-video-card">
          <span className="part-poster">
            <img src={poster} alt="" />
            <span className="part-play">
              <Icon name="play" />
            </span>
          </span>
          <span className="part-video-name">
            <strong>
              <span className="part-hidden">Play </span>
              {title}
            </strong>
            {length && <span>{length}</span>}
          </span>
        </button>
      }
    >
      <Player title={title} video={video} onClose={close} />
    </Dialog>
  );
}
