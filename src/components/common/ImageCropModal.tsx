'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Check, Crop, Loader2 } from 'lucide-react';

interface ImageCropModalProps {
  file: File | null;
  onCancel: () => void;
  onCropComplete: (croppedFile: File) => void;
  aspectRatio?: number; // default 4/3 for menu cards
  title?: string;
}

export default function ImageCropModal({
  file,
  onCancel,
  onCropComplete,
  aspectRatio = 4 / 3,
  title = 'Crop & Center Food Photo',
}: ImageCropModalProps) {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isExporting, setIsExporting] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  const FRAME_W = 340;
  const FRAME_H = Math.round(FRAME_W / aspectRatio);

  useEffect(() => {
    if (!file) {
      setImageSrc('');
      setImgDims(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImageSrc(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!file || !imageSrc) return null;

  const getBaseScale = () => {
    if (!imgDims) return 1;
    // Scale so image covers the crop frame at zoom = 1
    return Math.max(FRAME_W / imgDims.w, FRAME_H / imgDims.h);
  };

  const clampOffset = (nextX: number, nextY: number, currentZoom = zoom) => {
    if (!imgDims) return { x: nextX, y: nextY };
    const totalScale = getBaseScale() * currentZoom;
    const renderedW = imgDims.w * totalScale;
    const renderedH = imgDims.h * totalScale;
    const maxOffsetX = Math.max(0, (renderedW - FRAME_W) / 2);
    const maxOffsetY = Math.max(0, (renderedH - FRAME_H) / 2);
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const nextX = e.clientX - dragStart.x;
    const nextY = e.clientY - dragStart.y;
    setOffset(clampOffset(nextX, nextY));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZ = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZ);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZ));
  };

  const handleConfirmCrop = async () => {
    if (!imgRef.current || !imgDims) return;
    setIsExporting(true);

    try {
      const outputW = 800;
      const outputH = Math.round(outputW / aspectRatio);
      const canvas = document.createElement('canvas');
      canvas.width = outputW;
      canvas.height = outputH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      // White fallback background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outputW, outputH);

      const scaleFactor = getBaseScale() * zoom;
      const ratioToOutput = outputW / FRAME_W;

      const drawW = imgDims.w * scaleFactor * ratioToOutput;
      const drawH = imgDims.h * scaleFactor * ratioToOutput;
      const drawX = (outputW - drawW) / 2 + offset.x * ratioToOutput;
      const drawY = (outputH - drawH) / 2 + offset.y * ratioToOutput;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imgRef.current, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
      );

      if (!blob) throw new Error('Failed to generate cropped image');

      const baseName = file.name.replace(/\.[^/.]+$/, '');
      const croppedFile = new File([blob], `${baseName}_cropped.jpg`, {
        type: 'image/jpeg',
      });
      onCropComplete(croppedFile);
    } catch (err) {
      // Fallback to original file if canvas fails
      onCropComplete(file);
    } finally {
      setIsExporting(false);
    }
  };

  const baseScale = getBaseScale();
  const displayW = imgDims ? imgDims.w * baseScale * zoom : FRAME_W;
  const displayH = imgDims ? imgDims.h * baseScale * zoom : FRAME_H;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl border border-slate-200 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">{title}</h3>
              <p className="text-[11px] text-slate-500">
                Drag photo to center the food and adjust zoom
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Crop Frame */}
        <div className="flex justify-center">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: `${FRAME_W}px`, height: `${FRAME_H}px` }}
            className="relative overflow-hidden rounded-2xl bg-slate-900 border-2 border-amber-500 shadow-inner cursor-grab active:cursor-grabbing touch-none select-none"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
              }}
              style={{
                width: `${displayW}px`,
                height: `${displayH}px`,
                left: `calc(50% + ${offset.x}px)`,
                top: `calc(50% + ${offset.y}px)`,
                transform: 'translate(-50%, -50%)',
                maxWidth: 'none',
              }}
              className="absolute select-none pointer-events-none"
            />

            {/* Subtle Center Rule-of-Thirds Grid Overlay */}
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-35">
              <div className="border-r border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-b border-white/60" />
              <div className="border-r border-white/60" />
              <div className="border-r border-white/60" />
              <div />
            </div>
          </div>
        </div>

        {/* Zoom & Center Controls */}
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.15)}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
              className="flex-1 accent-amber-500 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.15)}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title="Reset to center"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Center</span>
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-500 font-medium">
            Zoom: {zoom.toFixed(2)}x • Exported crisp at 800×{Math.round(800 / aspectRatio)}px
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={isExporting}
            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmCrop}
            disabled={isExporting || !imgDims}
            className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-black text-xs rounded-xl shadow-md shadow-amber-500/20 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Crop &amp; Upload</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
