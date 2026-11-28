import { PhotoItem } from '../types';

/**
 * Generates realistic test images directly in-memory using Canvas
 * with deliberate underexposure, low-contrast, or color cast so the user
 * can test batch processing and see dramatic enhancements right away.
 */
export async function generateDemoBatch(): Promise<PhotoItem[]> {
  const demos = [
    {
      name: 'IMG_7921_mountain_mist.jpg',
      type: 'image/jpeg',
      scene: 'mountain',
      desc: 'Underexposed mountain valley with washed-out sky and crushed shadow details',
    },
    {
      name: 'DSC_0482_urban_night.jpg',
      type: 'image/jpeg',
      scene: 'night',
      desc: 'Low-light city street scene with high shadow noise and subdued neon accents',
    },
    {
      name: 'PORTRAIT_8819_warm_studio.jpg',
      type: 'image/jpeg',
      scene: 'portrait',
      desc: 'Soft backlit studio portrait needing dynamic skin tone warmth and eye clarity',
    },
    {
      name: 'PROD_2041_ceramic_vessel.jpg',
      type: 'image/jpeg',
      scene: 'product',
      desc: 'Commercial studio product shot requiring neutral white balance and sharp edges',
    },
    {
      name: 'LAKE_SUNSET_3310_golden.jpg',
      type: 'image/jpeg',
      scene: 'sunset',
      desc: 'High dynamic range sunset landscape with flat raw colors needing vibrance',
    },
  ];

  const results: PhotoItem[] = [];
  const releaseCreatedUrls = () => {
    results.forEach((item) => URL.revokeObjectURL(item.originalUrl));
  };

  for (let idx = 0; idx < demos.length; idx++) {
    const d = demos[idx];
    const width = 1280;
    const height = 850;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      releaseCreatedUrls();
      throw new Error('Canvas is unavailable; demo photos could not be generated.');
    }

    // Draw realistic scene
    if (d.scene === 'mountain') {
      // Sky gradient (flat hazy grey-blue)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.55);
      skyGrad.addColorStop(0, '#5a6b7c');
      skyGrad.addColorStop(1, '#8e9da8');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height * 0.55);

      // Distant mountain layers (underexposed silhouettes)
      ctx.fillStyle = '#424f5a';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.45);
      ctx.lineTo(width * 0.25, height * 0.28);
      ctx.lineTo(width * 0.55, height * 0.38);
      ctx.lineTo(width * 0.8, height * 0.24);
      ctx.lineTo(width, height * 0.42);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Near dark ridge (deep dark tones)
      ctx.fillStyle = '#1e2830';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.58);
      ctx.lineTo(width * 0.35, height * 0.44);
      ctx.lineTo(width * 0.7, height * 0.52);
      ctx.lineTo(width, height * 0.46);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Misty pine trees
      ctx.fillStyle = '#0f181f';
      for (let i = 0; i < 40; i++) {
        const x = (width / 40) * i + Math.random() * 20;
        const treeH = 60 + Math.random() * 80;
        const y = height * 0.65 + Math.random() * 80;
        ctx.beginPath();
        ctx.moveTo(x, y - treeH);
        ctx.lineTo(x - 14, y);
        ctx.lineTo(x + 14, y);
        ctx.closePath();
        ctx.fill();
      }

      // Add subtle atmospheric film grain
      const imgData = ctx.getImageData(0, 0, width, height);
      const data = imgData.data;
      for (let p = 0; p < data.length; p += 8) {
        const noise = (Math.random() - 0.5) * 14;
        data[p] = Math.max(0, Math.min(255, data[p] + noise));
        data[p + 1] = Math.max(0, Math.min(255, data[p + 1] + noise));
        data[p + 2] = Math.max(0, Math.min(255, data[p + 2] + noise));
      }
      ctx.putImageData(imgData, 0, 0);

    } else if (d.scene === 'night') {
      // Dark moody night street
      const nightGrad = ctx.createLinearGradient(0, 0, 0, height);
      nightGrad.addColorStop(0, '#0a0d14');
      nightGrad.addColorStop(0.6, '#111724');
      nightGrad.addColorStop(1, '#0e121a');
      ctx.fillStyle = nightGrad;
      ctx.fillRect(0, 0, width, height);

      // Distant wet asphalt reflection
      const wetGrad = ctx.createLinearGradient(0, height * 0.55, 0, height);
      wetGrad.addColorStop(0, '#131b26');
      wetGrad.addColorStop(1, '#070a0e');
      ctx.fillStyle = wetGrad;
      ctx.fillRect(0, height * 0.55, width, height * 0.45);

      // Neon shop fronts & window glows (subdued raw look)
      ctx.fillStyle = '#5c233c'; // Neon pink dim
      ctx.fillRect(width * 0.12, height * 0.35, 90, 140);
      ctx.fillStyle = '#224a52'; // Neon cyan dim
      ctx.fillRect(width * 0.65, height * 0.38, 120, 110);
      ctx.fillStyle = '#61481e'; // Warm lamp dim
      ctx.fillRect(width * 0.42, height * 0.4, 70, 90);

      // Wet streaks on ground
      ctx.fillStyle = 'rgba(120, 60, 90, 0.18)';
      ctx.fillRect(width * 0.1, height * 0.65, 140, 120);
      ctx.fillStyle = 'rgba(50, 120, 130, 0.15)';
      ctx.fillRect(width * 0.62, height * 0.68, 180, 100);

      // Low-light sensor noise
      const imgData = ctx.getImageData(0, 0, width, height);
      const data = imgData.data;
      for (let p = 0; p < data.length; p += 4) {
        const noise = (Math.random() - 0.5) * 28;
        data[p] = Math.max(0, Math.min(255, data[p] + noise));
        data[p + 1] = Math.max(0, Math.min(255, data[p + 1] + noise));
        data[p + 2] = Math.max(0, Math.min(255, data[p + 2] + noise));
      }
      ctx.putImageData(imgData, 0, 0);

    } else if (d.scene === 'portrait') {
      // Warm studio backdrop
      const portGrad = ctx.createRadialGradient(width * 0.5, height * 0.4, 50, width * 0.5, height * 0.4, 550);
      portGrad.addColorStop(0, '#5a463d');
      portGrad.addColorStop(0.7, '#2b211c');
      portGrad.addColorStop(1, '#18120f');
      ctx.fillStyle = portGrad;
      ctx.fillRect(0, 0, width, height);

      // Head silhouette with subtle skin tones
      ctx.fillStyle = '#7a5a48';
      ctx.beginPath();
      ctx.ellipse(width * 0.5, height * 0.42, 140, 180, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shoulders
      ctx.fillStyle = '#201815';
      ctx.beginPath();
      ctx.moveTo(width * 0.22, height);
      ctx.quadraticCurveTo(width * 0.32, height * 0.62, width * 0.5, height * 0.62);
      ctx.quadraticCurveTo(width * 0.68, height * 0.62, width * 0.78, height);
      ctx.closePath();
      ctx.fill();

      // Backlit rim light (cool rim)
      ctx.strokeStyle = '#c49b78';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.42, 142, Math.PI * 0.9, Math.PI * 1.6);
      ctx.stroke();

    } else if (d.scene === 'product') {
      // Off-white / concrete travertine background (slightly yellow tinted)
      ctx.fillStyle = '#ded5c5';
      ctx.fillRect(0, 0, width, height);

      // Podium shadow
      ctx.fillStyle = '#baa894';
      ctx.beginPath();
      ctx.ellipse(width * 0.5, height * 0.7, 240, 45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ceramic vessel body
      const potGrad = ctx.createLinearGradient(width * 0.35, 0, width * 0.65, 0);
      potGrad.addColorStop(0, '#59656f');
      potGrad.addColorStop(0.5, '#7f8f9e');
      potGrad.addColorStop(1, '#44515a');
      ctx.fillStyle = potGrad;
      ctx.beginPath();
      ctx.moveTo(width * 0.42, height * 0.32);
      ctx.quadraticCurveTo(width * 0.33, height * 0.52, width * 0.38, height * 0.68);
      ctx.lineTo(width * 0.62, height * 0.68);
      ctx.quadraticCurveTo(width * 0.67, height * 0.52, width * 0.58, height * 0.32);
      ctx.closePath();
      ctx.fill();

    } else {
      // Sunset scene (flat raw sensor look)
      const sunGrad = ctx.createLinearGradient(0, 0, 0, height);
      sunGrad.addColorStop(0, '#352e42');
      sunGrad.addColorStop(0.35, '#6a473b');
      sunGrad.addColorStop(0.55, '#8c5936');
      sunGrad.addColorStop(0.58, '#1f252a');
      sunGrad.addColorStop(1, '#0e1215');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      // Low sun disk
      ctx.fillStyle = '#ffcf94';
      ctx.beginPath();
      ctx.arc(width * 0.48, height * 0.52, 38, 0, Math.PI * 2);
      ctx.fill();

      // Lake water reflection
      ctx.fillStyle = 'rgba(230, 140, 80, 0.22)';
      ctx.fillRect(width * 0.42, height * 0.58, 120, height * 0.4);
    }

    let blob: Blob;
    try {
      blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Could not generate a demo photo.'))),
          'image/jpeg',
          0.88
        );
      });
    } catch (err: unknown) {
      releaseCreatedUrls();
      throw err;
    }

    const originalUrl = URL.createObjectURL(blob);
    
    // Thumbnail
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 300;
    thumbCanvas.height = 200;
    const tCtx = thumbCanvas.getContext('2d');
    if (tCtx) {
      tCtx.drawImage(canvas, 0, 0, 300, 200);
    }
    const thumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.75);

    // Free canvas buffers immediately
    canvas.width = 1;
    canvas.height = 1;
    thumbCanvas.width = 1;
    thumbCanvas.height = 1;

    results.push({
      id: `demo-${idx + 1}-${Date.now()}`,
      name: d.name,
      size: blob.size,
      type: 'image/jpeg',
      dimensions: { width, height },
      originalUrl,
      thumbnailUrl,
      status: 'queued',
      progress: 0,
    });
  }

  return results;
}
