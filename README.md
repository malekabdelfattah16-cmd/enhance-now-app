# Enhance Now ⚡📸

> Batch photo enhancer with on-device processing, editable presets, before/after comparison, and ZIP export.

![Platforms](https://img.shields.io/badge/Platforms-Windows%20%7C%20Android%20%7C%20iOS%20%7C%20Web-06b6d4)
![License](https://img.shields.io/badge/License-MIT-emerald)
[![Donate via Vodafone Cash](https://img.shields.io/badge/Donate-Vodafone%20Cash-e60000)](#donate)

---

## 🌟 Features

* **Batch Folder & Multi-Photo Upload**: Drag and drop an entire folder on desktop or pick dozens of photos at once—no uploading one by one.
* **Adjustable Processing Load**: Choose how many photo jobs to run and how long to pause between them.
* **Three Speed Modes**:
  * 🌿 **Eco Mode**: One photo job at a time with a pause between photos.
  * ⚡ **Balanced Mode**: Two photo jobs with a short pause between photos.
  * 🚀 **Turbo Mode**: Four photo jobs with no pause between photos; may make the interface less responsive.
* **Smart Presets, Custom Saved Formulas & Fine Controls**: Includes Smart Auto-Balance, Vivid Landscape, Studio Portrait, Low-Light Rescue, Clean E-Commerce, and Vintage Film, plus sliders for Exposure, Contrast, Clarity, Shadows, Highlights, Vibrance, Temperature, Sharpen, and Noise Reduction—with saved personal presets stored on your device.
* **Interactive Before / After Inspection**: Switch all photos between Original and Enhanced with one click, or open any photo for a split-slider and side-by-side comparison.
* **Batch History, Notes & Custom ZIP Naming**: Completed batches are saved locally on your device so you can search, sort, add notes, and re-download ZIPs later with custom date/preset/count naming rules.
* **Social Crop, Watermark & Privacy Stripping**: Optionally crop photos to 1:1, 4:5, 16:9, or 9:16, add subtle text watermarks, and automatically strip GPS/camera EXIF metadata (or preserve JPEG EXIF).
* **Simple Quality & Format Options**: Save in **720p**, **1080p**, **4K**, or **Original** resolution as **JPEG**, **WebP**, or **PNG** with adjustable compression quality.
* **Offline PWA & Local Processing**: After the app has loaded once, image enhancement runs on your device and the web app can work offline from its cache. When online, it checks for updates. Photos are not sent to update services.

---

## 📥 Download & Install

### Option 1: Web App (Instant — No Install Warnings)
* Open **[https://enhance-now.vercel.app](https://enhance-now.vercel.app)** in **Chrome**, **Edge**, or **Safari**.
* **Windows / Mac / Android:** Click **Install App** in the top bar (or your browser's Install icon) to add it like a native app.
* **iPhone / iPad:** Open in **Safari** → tap **Share** → **Add to Home Screen** (free, never expires).

### Option 2: Windows App (`.exe`)
1. Go to the [Releases](https://github.com/malekabdelfattah16-cmd/enhance-now/releases) page.
2. Download **`Enhance.Now.Setup.<version>.exe`** (Installer) or **`Enhance.Now.<version>.exe`** (Portable).
3. Windows may show a SmartScreen warning because the app is not code-signed. Only install it if you downloaded it from this repository's Releases page. You can compare its SHA-256 hash with `SHA256SUMS.txt` in the same release.

### Option 3: Android App (`.apk`)
1. Go to the [Releases](https://github.com/malekabdelfattah16-cmd/enhance-now/releases) page and download **`Enhance-Now-<version>.apk`**.
2. The APK currently offered on the Releases page is a debug build for sideloading/testing, not a Play Store release. Install only if you trust the source; Android may ask you to allow installs from that browser or file manager.

### Option 4: iPhone / iPad Sideload (`.ipa`)
* Download **`Enhance-Now-<version>.ipa`** from [Releases](https://github.com/malekabdelfattah16-cmd/enhance-now/releases). The IPA currently offered is unsigned; a sideloading tool such as **AltStore**, **SideStore**, or **Sideloadly** must sign it before installation.
* Free Apple ID signing is intended for personal testing and typically requires refreshing the app every 7 days. The Safari Home Screen install in Option 1 avoids sideloading.

## 🛠️ Development

Requires Node.js 22.

```sh
npm ci --legacy-peer-deps
npm run dev
```

Run `npm run lint` for the TypeScript check and `npm run build` for a production web build.
Desktop, Android, and iOS release packages are built and uploaded manually; new releases are not produced automatically.

---

## 🔒 Privacy

**Enhance Now** processes photos on your device and does not upload them to an app server. The web app checks Vercel for updates; desktop and native apps may query public GitHub release information. Photos are not sent in these requests.

---

## Donate

If **Enhance Now** saves you time, you can support ongoing updates and free Windows, Android, and iOS builds via **Vodafone Cash**:

![Vodafone Cash](https://img.shields.io/badge/Vodafone%20Cash-01012316501-e60000?style=for-the-badge)

* **Vodafone Cash:** `01012316501`

---

## 📄 License

MIT License — free for personal and commercial use.
