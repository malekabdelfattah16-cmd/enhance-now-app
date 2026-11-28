import {
  EnhancementSettings,
  EnhancementPresetId,
  AspectRatioOption,
  WatermarkConfig,
} from '../types';
import { applyMetadataPolicy } from './jpegMetadata';

export const DEFAULT_SETTINGS: EnhancementSettings = {
  preset: 'auto_smart',
  autoBalance: true,
  exposure: 0,
  contrast: 22,
  highlights: -16,
  shadows: 10,
  vibrance: 24,
  saturation: 8,
  temperature: 0,
  sharpness: 28,
  clarity: 26,
  denoise: 10,
};

export const PRESETS: Record<EnhancementPresetId, { name: string; description: string; settings: EnhancementSettings }> = {
  auto_smart: {
    name: 'Smart Auto-Balance',
    description: 'Adaptive exposure, auto white-balance, filmic contrast depth, and crisp local clarity.',
    settings: {
      preset: 'auto_smart',
      autoBalance: true,
      exposure: 0,
      contrast: 22,
      highlights: -16,
      shadows: 10,
      vibrance: 24,
      saturation: 8,
      temperature: 0,
      sharpness: 28,
      clarity: 26,
      denoise: 10,
    },
  },
  vivid_landscape: {
    name: 'Vivid Landscape',
    description: 'Deepened sky contrast, lush greens, rich vibrance, and punchy local texture for outdoor scenes.',
    settings: {
      preset: 'vivid_landscape',
      autoBalance: true,
      exposure: 0,
      contrast: 24,
      highlights: -20,
      shadows: 8,
      vibrance: 36,
      saturation: 14,
      temperature: -3,
      sharpness: 32,
      clarity: 34,
      denoise: 6,
    },
  },
  studio_portrait: {
    name: 'Studio Portrait',
    description: 'Flattering warm skin tones, gentle shadow fill, controlled highlights, and soft detail refinement.',
    settings: {
      preset: 'studio_portrait',
      autoBalance: true,
      exposure: 4,
      contrast: 14,
      highlights: -12,
      shadows: 16,
      vibrance: 16,
      saturation: 2,
      temperature: 6,
      sharpness: 18,
      clarity: 10,
      denoise: 25,
    },
  },
  low_light_rescue: {
    name: 'Low-Light Rescue',
    description: 'Recovers underexposed dark areas, applies luminance denoising, and boosts clarity with minimal grain.',
    settings: {
      preset: 'low_light_rescue',
      autoBalance: true,
      exposure: 24,
      contrast: 16,
      highlights: -10,
      shadows: 42,
      vibrance: 18,
      saturation: 6,
      temperature: 3,
      sharpness: 22,
      clarity: 18,
      denoise: 42,
    },
  },
  clean_product: {
    name: 'Clean E-Commerce',
    description: 'Neutral true-to-life white balance, crisp edges, pure whites, and accurate product coloration.',
    settings: {
      preset: 'clean_product',
      autoBalance: true,
      exposure: 6,
      contrast: 20,
      highlights: 0,
      shadows: 10,
      vibrance: 10,
      saturation: 4,
      temperature: 0,
      sharpness: 34,
      clarity: 28,
      denoise: 12,
    },
  },
  vintage_film: {
    name: 'Vintage Film Look',
    description: 'Lifted matte blacks, warm golden cast, gentle highlight roll-off, and subtle nostalgic film warmth.',
    settings: {
      preset: 'vintage_film',
      autoBalance: false,
      exposure: 4,
      contrast: -8,
      highlights: -20,
      shadows: 24,
      vibrance: 10,
      saturation: -10,
      temperature: 16,
      sharpness: 10,
      clarity: -6,
      denoise: 0,
    },
  },
  custom: {
    name: 'Custom Calibration',
    description: 'Fully manual adjustments tailored to your exact batch specifications.',
    settings: {
      preset: 'custom',
      autoBalance: false,
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      vibrance: 0,
      saturation: 0,
      temperature: 0,
      sharpness: 0,
      clarity: 0,
      denoise: 0,
    },
  },
};

export interface AutoBalanceStats {
  minLum: number;
  maxLum: number;
  meanLum: number;
  wbR: number;
  wbG: number;
  wbB: number;
}

/**
 * Calculates fast 8-bit Look-Up Tables (LUTs) for filmic tone mapping and white balance.
 * Pre-calculating 256 values saves millions of math operations during pixel loops!
 */
export function buildToneLuts(
  settings: EnhancementSettings,
  autoStats: AutoBalanceStats = {
    minLum: 0,
    maxLum: 255,
    meanLum: 128,
    wbR: 1,
    wbG: 1,
    wbB: 1,
  }
): { lutR: Uint8ClampedArray; lutG: Uint8ClampedArray; lutB: Uint8ClampedArray } {
  const lutR = new Uint8ClampedArray(256);
  const lutG = new Uint8ClampedArray(256);
  const lutB = new Uint8ClampedArray(256);

  // Adaptive exposure adjustment: lifts dark photos, tames blown highlights, leaves well-lit photos natural
  let autoEv = 0;
  if (settings.autoBalance) {
    if (autoStats.meanLum < 105) {
      autoEv = Math.min(0.42, (105 - autoStats.meanLum) / 115);
    } else if (autoStats.meanLum > 165) {
      autoEv = Math.max(-0.22, (160 - autoStats.meanLum) / 160);
    }
  }

  const expFactor = Math.pow(2, settings.exposure / 50 + autoEv);
  const contrastFactor = (259 * (settings.contrast + 128)) / (128 * (259 - settings.contrast));
  const sCurveStrength = settings.contrast > 0 ? (settings.contrast / 100) * 0.65 : 0;

  const shadowBoost = settings.shadows / 100;
  const highlightCompress = settings.highlights / 100;

  // Color temperature + auto white balance gains
  const temp = settings.temperature / 100;
  const rTempFactor = (temp > 0 ? 1 + temp * 0.15 : 1 + temp * 0.05) * (settings.autoBalance ? autoStats.wbR : 1);
  const gTempFactor = settings.autoBalance ? autoStats.wbG : 1;
  const bTempFactor = (temp < 0 ? 1 - temp * 0.18 : 1 - temp * 0.12) * (settings.autoBalance ? autoStats.wbB : 1);

  const rawRange = autoStats.maxLum - autoStats.minLum;
  const dynamicRange = Math.max(1, rawRange);

  for (let i = 0; i < 256; i++) {
    // 1. Anchored black/white dynamic range stretch (blended 65% to preserve deep blacks without harsh clipping)
    let v = i;
    if (settings.autoBalance && rawRange >= 24 && rawRange < 245) {
      const stretched = Math.max(0, Math.min(255, ((v - autoStats.minLum) * 255) / dynamicRange));
      v = v * 0.35 + stretched * 0.65;
    }

    // 2. Exposure
    v = v * expFactor;

    // 3. Targeted deep shadow recovery (focuses on bottom 45% luminance without washing out midtones)
    const normShadow = Math.min(1, Math.max(0, v / 255));
    if (shadowBoost > 0 && normShadow < 0.45) {
      const shadowMask = Math.pow(1 - normShadow / 0.45, 1.6);
      v += shadowBoost * shadowMask * 56;
    } else if (shadowBoost < 0 && normShadow < 0.45) {
      const shadowMask = Math.pow(1 - normShadow / 0.45, 1.4);
      v += shadowBoost * shadowMask * 38;
    }

    // 4. Smooth highlight roll-off / boost (targets top 45% luminance)
    const normHigh = Math.min(1, Math.max(0, v / 255));
    if (highlightCompress < 0 && normHigh > 0.55) {
      const highlightMask = Math.pow((normHigh - 0.55) / 0.45, 1.4);
      v += highlightCompress * highlightMask * 55;
    } else if (highlightCompress > 0 && normHigh > 0.55) {
      const highlightMask = Math.pow((normHigh - 0.55) / 0.45, 1.4);
      v += highlightCompress * highlightMask * 40;
    }

    // 5. Contrast + Filmic S-Curve depth
    v = contrastFactor * (v - 128) + 128;
    if (sCurveStrength > 0) {
      const x = Math.min(1, Math.max(0, v / 255));
      const sVal = (x - Math.sin(2 * Math.PI * x) / (2 * Math.PI)) * 255;
      v = v * (1 - sCurveStrength) + sVal * sCurveStrength;
    }

    const baseVal = Math.max(0, Math.min(255, v));

    lutR[i] = Math.max(0, Math.min(255, Math.round(baseVal * rTempFactor)));
    lutG[i] = Math.max(0, Math.min(255, Math.round(baseVal * gTempFactor)));
    lutB[i] = Math.max(0, Math.min(255, Math.round(baseVal * bTempFactor)));
  }

  return { lutR, lutG, lutB };
}

/**
 * Fast subsampled histogram & white-balance analysis.
 * Computes 1.5% / 98.5% luminance bounds, mean luminance, and gentle grey-world RGB multipliers.
 */
export function calculateFastAutoLevels(imageData: ImageData): AutoBalanceStats {
  const data = imageData.data;
  const totalPixels = data.length / 4;
  const stride = Math.max(4, Math.floor(Math.sqrt(totalPixels)));
  const hist = new Uint32Array(256);
  let sampledCount = 0;
  let sumLum = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let wbCount = 0;

  for (let i = 0; i < data.length; i += stride * 4) {
    if (data[i + 3] < 20) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lumFloat = 0.299 * r + 0.587 * g + 0.114 * b;
    const lum = Math.min(255, Math.max(0, Math.round(lumFloat)));
    hist[lum]++;
    sumLum += lumFloat;
    sampledCount++;

    if (lumFloat >= 25 && lumFloat <= 238) {
      sumR += r;
      sumG += g;
      sumB += b;
      wbCount++;
    }
  }

  if (sampledCount === 0) {
    return { minLum: 0, maxLum: 255, meanLum: 128, wbR: 1, wbG: 1, wbB: 1 };
  }

  const lowCutoff = Math.floor(sampledCount * 0.015);
  const highCutoff = Math.floor(sampledCount * 0.985);

  let accum = 0;
  let minLum = 0;
  let maxLum = 255;
  let foundMin = false;

  for (let i = 0; i < 256; i++) {
    accum += hist[i];
    if (!foundMin && accum >= lowCutoff) {
      minLum = i;
      foundMin = true;
    }
    if (accum >= highCutoff) {
      maxLum = i;
      break;
    }
  }

  let wbR = 1;
  let wbG = 1;
  let wbB = 1;
  if (wbCount >= 16) {
    const meanR = sumR / wbCount;
    const meanG = sumG / wbCount;
    const meanB = sumB / wbCount;
    const avg = (meanR + meanG + meanB) / 3;
    if (meanR > 8 && meanG > 8 && meanB > 8) {
      wbR = Math.max(0.88, Math.min(1.12, 1 + 0.4 * (avg / meanR - 1)));
      wbG = Math.max(0.88, Math.min(1.12, 1 + 0.4 * (avg / meanG - 1)));
      wbB = Math.max(0.88, Math.min(1.12, 1 + 0.4 * (avg / meanB - 1)));
    }
  }

  return {
    minLum,
    maxLum,
    meanLum: sumLum / sampledCount,
    wbR,
    wbG,
    wbB,
  };
}

/**
 * Applies sharpening / clarity using an unsharp mask convolution.
 * Uses integer math and optional edge skipping for maximum CPU efficiency.
 */
function applyFastSharpen(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
) {
  if (amount <= 0) return;
  const weight = amount / 100; // 0 to 1
  const copy = new Uint8ClampedArray(data);

  // 3x3 Laplacian / Unsharp Kernel:
  //  0  -1   0
  // -1   5  -1
  //  0  -1   0
  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width * 4;
    const upOffset = (y - 1) * width * 4;
    const downOffset = (y + 1) * width * 4;

    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x * 4;
      if (copy[idx + 3] < 20) continue;

      const upIdx = upOffset + x * 4;
      const downIdx = downOffset + x * 4;
      const leftIdx = rowOffset + (x - 1) * 4;
      const rightIdx = rowOffset + (x + 1) * 4;

      const upOk = copy[upIdx + 3] >= 20;
      const downOk = copy[downIdx + 3] >= 20;
      const leftOk = copy[leftIdx + 3] >= 20;
      const rightOk = copy[rightIdx + 3] >= 20;

      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const up = upOk ? copy[upIdx + c] : center;
        const down = downOk ? copy[downIdx + c] : center;
        const left = leftOk ? copy[leftIdx + c] : center;
        const right = rightOk ? copy[rightIdx + c] : center;

        // High-pass difference
        const laplacian = 4 * center - up - down - left - right;
        const sharpened = center + laplacian * weight * 0.6;
        data[idx + c] = sharpened < 0 ? 0 : sharpened > 255 ? 255 : sharpened;
      }
    }
  }
}

/**
 * Fast smart vibrance and saturation adjustment.
 * Vibrance selectively boosts lower-saturated colors while protecting skin tones (yellow/orange).
 */
function applyVibranceAndSaturation(
  data: Uint8ClampedArray,
  vibrance: number,
  saturation: number
) {
  if (vibrance === 0 && saturation === 0) return;

  const vibFactor = vibrance / 100;
  const satFactor = saturation / 100;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 20) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const l = (max + min) / 2;

    if (delta === 0) continue; // Pure grey, no saturation adjustment needed

    const denom = l > 128 ? 510 - max - min : max + min;
    const currentSat = denom > 0 ? delta / denom : 0;

    // Vibrance adjustment: boost less saturated colors more
    let adjustment = satFactor;
    if (vibFactor !== 0) {
      // Inversely proportional to current saturation
      const vibWeight = (1 - currentSat) * vibFactor;
      // Protect skin tones (r > g > b)
      const isSkin = r > g && g > b && r - b < 120;
      adjustment += isSkin ? vibWeight * 0.4 : vibWeight;
    }

    if (adjustment === 0) continue;

    // Apply saturation scaling
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = Math.max(0, Math.min(255, Math.round(lum + (r - lum) * (1 + adjustment))));
    data[i + 1] = Math.max(0, Math.min(255, Math.round(lum + (g - lum) * (1 + adjustment))));
    data[i + 2] = Math.max(0, Math.min(255, Math.round(lum + (b - lum) * (1 + adjustment))));
  }
}

/**
 * Fast subtle denoise approximation (box blur blended with original to preserve edges).
 */
function applyFastDenoise(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  denoiseAmount: number
) {
  if (denoiseAmount <= 0) return;
  const blend = (denoiseAmount / 100) * 0.35; // keep subtle so fine details stay crisp
  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width * 4;
    const upOffset = (y - 1) * width * 4;
    const downOffset = (y + 1) * width * 4;

    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x * 4;
      if (copy[idx + 3] < 20) continue;

      const upIdx = upOffset + x * 4;
      const downIdx = downOffset + x * 4;
      const leftIdx = rowOffset + (x - 1) * 4;
      const rightIdx = rowOffset + (x + 1) * 4;

      const upOk = copy[upIdx + 3] >= 20;
      const downOk = copy[downIdx + 3] >= 20;
      const leftOk = copy[leftIdx + 3] >= 20;
      const rightOk = copy[rightIdx + 3] >= 20;

      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const up = upOk ? copy[upIdx + c] : center;
        const down = downOk ? copy[downIdx + c] : center;
        const left = leftOk ? copy[leftIdx + c] : center;
        const right = rightOk ? copy[rightIdx + c] : center;
        const avg = (up + down + left + right) * 0.25;

        // Edge threshold: only smooth if difference is small (noise), preserve strong edges
        if (Math.abs(center - avg) < 22) {
          data[idx + c] = Math.round(center * (1 - blend) + avg * blend);
        }
      }
    }
  }
}

/**
 * Fast O(W*H) separable wide-radius Clarity (midtone local contrast).
 * Gives photos crisp structure and depth without brightening overall exposure.
 */
function applyLocalClarity(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  clarityAmount: number
) {
  if (clarityAmount === 0 || width < 4 || height < 4) return;

  const totalPixels = width * height;
  const lumBuf = new Float32Array(totalPixels);
  const maskBuf = new Float32Array(totalPixels);
  const horizLum = new Float32Array(totalPixels);
  const horizMask = new Float32Array(totalPixels);
  const blurred = new Float32Array(totalPixels);

  for (let p = 0; p < totalPixels; p++) {
    const idx = p * 4;
    if (data[idx + 3] >= 20) {
      lumBuf[p] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      maskBuf[p] = 1;
    }
  }

  const radius = Math.max(4, Math.min(12, Math.round(Math.min(width, height) / 130)));

  // Horizontal sliding window pass (weighted so transparent regions don't bleed darkness into opaque edges)
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let lumSum = 0;
    let wSum = 0;
    for (let k = -radius; k <= radius; k++) {
      const clampedX = k < 0 ? 0 : k >= width ? width - 1 : k;
      lumSum += lumBuf[row + clampedX];
      wSum += maskBuf[row + clampedX];
    }
    for (let x = 0; x < width; x++) {
      horizLum[row + x] = lumSum;
      horizMask[row + x] = wSum;
      const addX = x + radius + 1 >= width ? width - 1 : x + radius + 1;
      const subX = x - radius < 0 ? 0 : x - radius;
      lumSum += lumBuf[row + addX] - lumBuf[row + subX];
      wSum += maskBuf[row + addX] - maskBuf[row + subX];
    }
  }

  // Vertical sliding window pass
  for (let x = 0; x < width; x++) {
    let lumSum = 0;
    let wSum = 0;
    for (let k = -radius; k <= radius; k++) {
      const clampedY = k < 0 ? 0 : k >= height ? height - 1 : k;
      lumSum += horizLum[clampedY * width + x];
      wSum += horizMask[clampedY * width + x];
    }
    for (let y = 0; y < height; y++) {
      const idxP = y * width + x;
      blurred[idxP] = wSum > 0 ? lumSum / wSum : lumBuf[idxP];
      const addY = y + radius + 1 >= height ? height - 1 : y + radius + 1;
      const subY = y - radius < 0 ? 0 : y - radius;
      lumSum += horizLum[addY * width + x] - horizLum[subY * width + x];
      wSum += horizMask[addY * width + x] - horizMask[subY * width + x];
    }
  }

  const strength = (clarityAmount / 100) * 0.85;
  for (let p = 0; p < totalPixels; p++) {
    const idx = p * 4;
    if (data[idx + 3] < 20) continue;

    const origLum = lumBuf[p];
    const detail = origLum - blurred[p];
    // Weight strongest in midtones, gentle near pure black/white to avoid haloing
    const midMask = 1 - Math.abs(origLum / 127.5 - 1);
    const delta = detail * strength * (0.4 + 0.6 * midMask);

    data[idx] = Math.max(0, Math.min(255, Math.round(data[idx] + delta)));
    data[idx + 1] = Math.max(0, Math.min(255, Math.round(data[idx + 1] + delta)));
    data[idx + 2] = Math.max(0, Math.min(255, Math.round(data[idx + 2] + delta)));
  }
}

export interface EnhanceImageOptions {
  aspectRatio?: AspectRatioOption;
  watermark?: WatermarkConfig;
  stripMetadata?: boolean;
  originalFile?: Blob;
}

function getAspectRatioValue(aspectRatio: AspectRatioOption | undefined): number | null {
  switch (aspectRatio) {
    case '1:1':
      return 1;
    case '4:5':
      return 4 / 5;
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    default:
      return null;
  }
}

function drawWatermarkOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  watermark: WatermarkConfig
) {
  const label = watermark.text.trim();
  if (!watermark.enabled || !label) return;

  const minSide = Math.min(width, height);
  const fontSize = Math.max(14, Math.min(64, Math.round(minSide * 0.035)));
  const padding = Math.max(14, Math.round(minSide * 0.032));
  const opacity = Math.max(0.15, Math.min(0.95, watermark.opacity));

  ctx.save();
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.globalAlpha = opacity;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.25));
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = '#ffffff';

  if (watermark.position === 'center') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width / 2, height / 2, width - padding * 2);
    ctx.restore();
    return;
  }

  const isRight = watermark.position === 'bottom-right' || watermark.position === 'top-right';
  const isBottom = watermark.position === 'bottom-right' || watermark.position === 'bottom-left';
  ctx.textAlign = isRight ? 'right' : 'left';
  ctx.textBaseline = isBottom ? 'bottom' : 'top';

  const x = isRight ? width - padding : padding;
  const y = isBottom ? height - padding : padding;
  ctx.fillText(label, x, y, width - padding * 2);
  ctx.restore();
}

/**
 * Core processor: enhances an HTMLImageElement or ImageBitmap using canvas and precomputed LUTs.
 * Supports aspect-ratio center cropping, watermark stamping, and metadata privacy rules.
 */
export async function enhanceImageSource(
  imageSource: HTMLImageElement | ImageBitmap,
  settings: EnhancementSettings,
  maxDimension = 0, // 0 = retain original
  outputFormat: string = 'image/jpeg',
  outputQuality: number = 0.9,
  options: EnhanceImageOptions = {}
): Promise<{ blob: Blob; url: string; width: number; height: number }> {
  // Determine source dimensions
  const srcW =
    imageSource instanceof HTMLImageElement
      ? imageSource.naturalWidth || imageSource.width
      : imageSource.width;
  const srcH =
    imageSource instanceof HTMLImageElement
      ? imageSource.naturalHeight || imageSource.height
      : imageSource.height;
  if (!srcW || !srcH) {
    throw new Error('Invalid image dimensions');
  }

  // Optional centered social aspect crop
  let cropX = 0;
  let cropY = 0;
  let cropW = srcW;
  let cropH = srcH;
  const targetAspect = getAspectRatioValue(options.aspectRatio);
  if (targetAspect !== null) {
    const srcAspect = srcW / srcH;
    if (srcAspect > targetAspect) {
      cropW = Math.max(1, Math.round(srcH * targetAspect));
      cropX = Math.floor((srcW - cropW) / 2);
    } else if (srcAspect < targetAspect) {
      cropH = Math.max(1, Math.round(srcW / targetAspect));
      cropY = Math.floor((srcH - cropH) / 2);
    }
  }

  let targetW = cropW;
  let targetH = cropH;

  if (maxDimension > 0 && (cropW > maxDimension || cropH > maxDimension)) {
    if (cropW >= cropH) {
      targetW = maxDimension;
      targetH = Math.max(1, Math.round((cropH / cropW) * maxDimension));
    } else {
      targetH = maxDimension;
      targetW = Math.max(1, Math.round((cropW / cropH) * maxDimension));
    }
  }

  // Create canvas
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    throw new Error('Canvas 2D context not available');
  }

  // Draw source (cropped + scaled) onto canvas with high quality smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imageSource, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);

  // Extract pixel buffer
  const imgData = ctx.getImageData(0, 0, targetW, targetH);
  const data = imgData.data;

  // 1. Calculate fast auto levels, adaptive EV, and white balance if enabled
  const autoStats: AutoBalanceStats = settings.autoBalance
    ? calculateFastAutoLevels(imgData)
    : { minLum: 0, maxLum: 255, meanLum: 128, wbR: 1, wbG: 1, wbB: 1 };

  // 2. Precompute Look-Up Tables (LUTs) — saves massive CPU cycles!
  const { lutR, lutG, lutB } = buildToneLuts(settings, autoStats);

  // 3. Fast O(1) LUT Tone Mapping pass
  for (let i = 0; i < data.length; i += 4) {
    data[i] = lutR[data[i]];
    data[i + 1] = lutG[data[i + 1]];
    data[i + 2] = lutB[data[i + 2]];
  }

  // 4. Vibrance & Saturation pass
  if (settings.vibrance !== 0 || settings.saturation !== 0) {
    applyVibranceAndSaturation(data, settings.vibrance, settings.saturation);
  }

  // 5. Optional Denoise pass
  if (settings.denoise > 0) {
    applyFastDenoise(data, targetW, targetH, settings.denoise);
  }

  // 6. Wide-radius Local Clarity (midtone punch)
  if (settings.clarity !== 0) {
    applyLocalClarity(data, targetW, targetH, settings.clarity);
  }

  // 7. Fine Edge Sharpen pass
  if (settings.sharpness > 0) {
    applyFastSharpen(data, targetW, targetH, settings.sharpness);
  }

  // Determine final MIME type early so alpha handling can composite cleanly for JPEG
  const mimeType = outputFormat === 'original' ? 'image/jpeg' : outputFormat;
  if (mimeType === 'image/jpeg') {
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha < 255) {
        const a = alpha / 255;
        const inv = 255 * (1 - a);
        data[i] = Math.round(data[i] * a + inv);
        data[i + 1] = Math.round(data[i + 1] * a + inv);
        data[i + 2] = Math.round(data[i + 2] * a + inv);
        data[i + 3] = 255;
      }
    }
  }

  // Put enhanced pixel buffer back onto canvas
  ctx.putImageData(imgData, 0, 0);

  // Optional watermark overlay
  if (options.watermark?.enabled && options.watermark.text.trim()) {
    drawWatermarkOverlay(ctx, targetW, targetH, options.watermark);
  }

  // Convert to Blob with proper format
  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else
          reject(
            new Error(
              'Image exceeds browser canvas memory limit — try switching Quality from Original to 4K or 1080p.'
            )
          );
      },
      mimeType,
      outputQuality
    );
  });

  // Apply metadata privacy policy (strip EXIF/GPS by default, or preserve JPEG APP1 EXIF)
  const blob = await applyMetadataPolicy(
    options.originalFile,
    rawBlob,
    options.stripMetadata ?? true
  );

  const url = URL.createObjectURL(blob);

  // Clean canvas dimensions to help browser garbage collector
  canvas.width = 1;
  canvas.height = 1;

  return { blob, url, width: targetW, height: targetH };
}

/**
 * Creates a lightweight thumbnail for quick preview and low memory usage.
 */
export async function createThumbnail(file: File, maxDim = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > h) {
        if (w > maxDim) {
          h = Math.round((h / w) * maxDim);
          w = maxDim;
        }
      } else {
        if (h > maxDim) {
          w = Math.round((w / h) * maxDim);
          h = maxDim;
        }
      }
      w = Math.max(1, w);
      h = Math.max(1, h);

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        const thumbUrl = canvas.toDataURL('image/jpeg', 0.8);
        URL.revokeObjectURL(objectUrl);
        canvas.width = 1;
        canvas.height = 1;
        resolve(thumbUrl);
      } else {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to create thumbnail context'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image for thumbnail'));
    };
    img.src = objectUrl;
  });
}
