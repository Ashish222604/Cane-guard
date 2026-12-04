import { Camera, RefreshCw, VideoOff } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function WebcamCapture({ open, onClose, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setReady(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopStream();
      return undefined;
    }
    let cancelled = false;
    setError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser does not expose a webcam API. Try Chrome or Edge.');
      return undefined;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'environment' },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => setReady(true);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.name === 'NotAllowedError') {
          setError('Camera permission was denied. Allow camera access in the browser and try again.');
        } else if (err?.name === 'NotFoundError') {
          setError('No webcam was found on this machine.');
        } else {
          setError(err?.message || 'Could not start the webcam.');
        }
      });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, stopStream]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `webcam-leaf-${Date.now()}.jpg`, { type: 'image/jpeg' });
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.92,
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Capture a sugarcane leaf"
      subtitle="Center the symptomatic area, use bright indirect light, and keep the leaf sharp."
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Photos are processed locally by your CaneGuard backend.
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleCapture} disabled={!ready} icon={Camera}>
              Capture Photo
            </Button>
          </div>
        </div>
      }
    >
      <div className="relative rounded-md overflow-hidden bg-light-surface-container dark:bg-dark-surface-container aspect-[4/3]">
        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-gutter-lg text-center">
            <VideoOff className="w-8 h-8 text-danger dark:text-dark-error" aria-hidden="true" />
            <p className="font-label text-label-lg">Webcam unavailable</p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              {error}
            </p>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()} icon={RefreshCw}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover -scale-x-100"
              aria-label="Live webcam preview"
            />
            {!ready && (
              <div className="absolute inset-0 flex items-center justify-center bg-light-surface-container dark:bg-dark-surface-container">
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Starting camera…
                </p>
              </div>
            )}
            <div className="absolute inset-0 pointer-events-none border-[24px] border-black/20">
              <div className="w-full h-full border border-white/60 rounded-sm" />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
