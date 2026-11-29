# Enhance Now

**A private, on-device batch photo enhancer for the web and desktop.**

[![Live demo](https://img.shields.io/badge/Try%20the%20live%20app-enhance--now.vercel.app-06b6d4)](https://enhance-now.vercel.app)
[![Latest release](https://img.shields.io/github/v/release/malekabdelfattah16-cmd/enhance-now-app)](https://github.com/malekabdelfattah16-cmd/enhance-now-app/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
![Platforms](https://img.shields.io/badge/platforms-Web%20%7C%20Windows%20%7C%20Android%20%7C%20iOS-111827)

Enhance Now processes photos locally in the browser. It supports batch uploads, editable presets, before/after previews, social crops, metadata controls, and ZIP export.

**[Try the live app](https://enhance-now.vercel.app)** · **[Download v1.0.0](https://github.com/malekabdelfattah16-cmd/enhance-now-app/releases/tag/v1.0.0)**

## Highlights

- Batch folder and multi-photo uploads
- Exposure, contrast, clarity, shadow, highlight, vibrance, temperature, sharpening, and noise controls
- Original, side-by-side, and split-slider comparisons
- Reusable presets and locally saved batch history
- JPEG, PNG, and WebP export in a custom ZIP
- Social crops and optional text watermarks
- Eco, Balanced, and Turbo processing modes

## Download

| Platform | How to get it |
|---|---|
| Web / PWA | [Open Enhance Now](https://enhance-now.vercel.app), then use the browser install option |
| iPhone / iPad | Open the PWA in Safari and choose **Share → Add to Home Screen** |
| Windows | Download the installer or portable app from [v1.0.0](https://github.com/malekabdelfattah16-cmd/enhance-now-app/releases/tag/v1.0.0) |
| Android | Download the sideloadable debug APK from [v1.0.0](https://github.com/malekabdelfattah16-cmd/enhance-now-app/releases/tag/v1.0.0) |
| iOS | Download the unsigned IPA and sign it with a compatible sideloading tool |

Windows SmartScreen may warn about v1.0.0 because it is unsigned. Download only from the official release page and compare assets with `SHA256SUMS.txt`.

## Privacy

Photo enhancement happens on the user's device. Enhance Now does not upload photos to an application server. The web app and desktop/native clients may make network requests for update information.

## Development

Requires Node.js 22.

```sh
npm ci --legacy-peer-deps
npm run dev
```

Run `npm run lint` for the TypeScript check and `npm run build` for a production web build. Desktop, Android, and iOS release packages are built and uploaded manually; new releases are not produced automatically.

## Support

If Enhance Now saves you time, support ongoing updates with Vodafone Cash:

**Vodafone Cash:** `01012316501`

## License

[MIT](LICENSE)
