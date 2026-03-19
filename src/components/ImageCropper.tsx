import React, { useState, useRef, useEffect } from 'react';
import ReactCrop, { Crop, PixelCrop, makeAspectCrop, centerCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Button } from '@/components/ui/button';
import { X, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { canvasToBlob } from '@/utils/imageUpload';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedImageBlob: Blob) => void;
  onCancel: () => void;
  aspect?: number; // Aspect ratio (width/height), undefined for free crop
}

export function ImageCropper({ imageSrc, onCropComplete, onCancel, aspect }: ImageCropperProps) {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [scale, setScale] = useState(1);
  const [rotate, setRotate] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Initialize crop when image loads
  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget;
    const crop = makeAspectCrop(
      {
        unit: '%',
        width: 90,
      },
      aspect || 16 / 9,
      width,
      height
    );
    setCrop(centerCrop(crop, width, height));
  }

  // Draw cropped image to canvas
  useEffect(() => {
    if (!completedCrop || !imgRef.current || !canvasRef.current) {
      return;
    }

    const image = imgRef.current;
    const canvas = canvasRef.current;
    const crop = completedCrop;

    // Calculate scale factors (accounting for CSS transform scale)
    const scaleX = (image.naturalWidth / image.width) / scale;
    const scaleY = (image.naturalHeight / image.height) / scale;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return;
    }

    const pixelRatio = window.devicePixelRatio;
    const outputWidth = crop.width * scaleX;
    const outputHeight = crop.height * scaleY;
    
    canvas.width = outputWidth * pixelRatio;
    canvas.height = outputHeight * pixelRatio;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.imageSmoothingQuality = 'high';

    const cropX = crop.x * scaleX;
    const cropY = crop.y * scaleY;

    // Handle rotation
    if (rotate !== 0) {
      const rotateRads = (rotate * Math.PI) / 180;
      const centerX = outputWidth / 2;
      const centerY = outputHeight / 2;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotateRads);
      ctx.translate(-centerX, -centerY);
      
      ctx.drawImage(
        image,
        cropX,
        cropY,
        outputWidth,
        outputHeight,
        0,
        0,
        outputWidth,
        outputHeight
      );
      
      ctx.restore();
    } else {
      // Simple crop without rotation
      ctx.drawImage(
        image,
        cropX,
        cropY,
        outputWidth,
        outputHeight,
        0,
        0,
        outputWidth,
        outputHeight
      );
    }
  }, [completedCrop, scale, rotate]);

  const handleCropComplete = async () => {
    if (!canvasRef.current) {
      return;
    }

    try {
      const blob = await canvasToBlob(canvasRef.current, 0.92);
      onCropComplete(blob);
    } catch (error) {
      console.error('Error creating cropped image:', error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">Crop Image</h3>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Zoom:</label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setScale(Math.max(0.5, scale - 0.1))}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm w-12 text-center">{Math.round(scale * 100)}%</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setScale(Math.min(3, scale + 0.1))}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Rotate:</label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRotate((rotate + 90) % 360)}
              >
                <RotateCw className="h-4 w-4" />
              </Button>
              <span className="text-sm w-12 text-center">{rotate}°</span>
            </div>
          </div>

          {/* Image with crop overlay */}
          <div className="flex justify-center">
            <ReactCrop
              crop={crop}
              onChange={(_, percentCrop) => setCrop(percentCrop)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={aspect}
              minWidth={50}
              minHeight={50}
            >
              <img
                ref={imgRef}
                alt="Crop me"
                src={imageSrc}
                style={{
                  transform: `scale(${scale}) rotate(${rotate}deg)`,
                  maxWidth: '100%',
                  maxHeight: '70vh'
                }}
                onLoad={onImageLoad}
              />
            </ReactCrop>
          </div>

          {/* Hidden canvas for processing */}
          <canvas
            ref={canvasRef}
            style={{ display: 'none' }}
          />
        </div>

        {/* Actions */}
        <div className="p-4 border-t flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={handleCropComplete} disabled={!completedCrop}>
            Apply Crop
          </Button>
        </div>
      </div>
    </div>
  );
}

