# The Morning You App Icon Generation Guide

This document contains instructions for generating all required app icons from the SVG assets.

## Required PNG Assets

### Main App Icon (`icon.png`)

- **Size**: 1024x1024px
- **Source**: `app-icon.svg`
- **Usage**: Primary app icon for iOS App Store and Google Play Store

### Android Adaptive Icon (`adaptive-icon.png`)

- **Size**: 1024x1024px (foreground only)
- **Source**: `adaptive-icon.svg`
- **Background**: #1E1B4B (set in app.json)
- **Usage**: Android adaptive icon foreground

### Splash Screen (`splash-icon.png`)

- **Size**: 1080x1920px (can be scaled to other splash sizes)
- **Source**: `splash-screen.svg`
- **Usage**: App loading screen

### Notification Icon (`notification-icon.png`)

- **Size**: 96x96px
- **Source**: `notification-icon.svg`
- **Usage**: Push notifications and system tray

### Web Favicon (`favicon.png`)

- **Size**: 32x32px
- **Source**: `favicon.svg`
- **Usage**: Web app favicon

## Generation Commands

### Using Inkscape (Recommended)

```bash
# Main app icon
inkscape --export-type=png --export-width=1024 --export-height=1024 --export-filename=icon.png app-icon.svg

# Android adaptive icon
inkscape --export-type=png --export-width=1024 --export-height=1024 --export-filename=adaptive-icon.png adaptive-icon.svg

# Splash screen
inkscape --export-type=png --export-width=1080 --export-height=1920 --export-filename=splash-icon.png splash-screen.svg

# Notification icon
inkscape --export-type=png --export-width=96 --export-height=96 --export-filename=notification-icon.png notification-icon.svg

# Favicon
inkscape --export-type=png --export-width=32 --export-height=32 --export-filename=favicon.png favicon.svg
```

### Using ImageMagick

```bash
# Main app icon
magick -background transparent app-icon.svg -resize 1024x1024 icon.png

# Android adaptive icon
magick -background transparent adaptive-icon.svg -resize 1024x1024 adaptive-icon.png

# Splash screen
magick -background transparent splash-screen.svg -resize 1080x1920 splash-icon.png

# Notification icon
magick -background transparent notification-icon.svg -resize 96x96 notification-icon.png

# Favicon
magick -background transparent favicon.svg -resize 32x32 favicon.png
```

### Using Online Converters

If you don't have command-line tools installed:

1. **CloudConvert**: https://cloudconvert.com/svg-to-png
2. **Convertio**: https://convertio.co/svg-png/
3. **OnlineConverter**: https://www.onlineconverter.com/svg-to-png

Upload each SVG file and set the output dimensions as specified above.

## iOS Icon Sizes (Additional)

For complete iOS support, you may also want to generate these additional sizes:

```bash
# iPhone App Icon (60pt)
inkscape --export-type=png --export-width=180 --export-height=180 --export-filename=icon-180.png app-icon.svg

# iPad App Icon (76pt)
inkscape --export-type=png --export-width=228 --export-height=228 --export-filename=icon-228.png app-icon.svg

# iPhone Spotlight (40pt)
inkscape --export-type=png --export-width=120 --export-height=120 --export-filename=icon-120.png app-icon.svg

# iPhone Settings (29pt)
inkscape --export-type=png --export-width=87 --export-height=87 --export-filename=icon-87.png app-icon.svg
```

## Android Icon Sizes (Additional)

For different Android screen densities:

```bash
# MDPI (48x48)
inkscape --export-type=png --export-width=48 --export-height=48 --export-filename=icon-mdpi.png app-icon.svg

# HDPI (72x72)
inkscape --export-type=png --export-width=72 --export-height=72 --export-filename=icon-hdpi.png app-icon.svg

# XHDPI (96x96)
inkscape --export-type=png --export-width=96 --export-height=96 --export-filename=icon-xhdpi.png app-icon.svg

# XXHDPI (144x144)
inkscape --export-type=png --export-width=144 --export-height=144 --export-filename=icon-xxhdpi.png app-icon.svg

# XXXHDPI (192x192)
inkscape --export-type=png --export-width=192 --export-height=192 --export-filename=icon-xxxhdpi.png app-icon.svg
```

## Quality Settings

For best results:

- Use **high-quality rendering** settings
- Ensure **transparent backgrounds** where appropriate
- **Optimize PNG files** after generation for smaller file sizes
- **Test icons** on actual devices to ensure clarity

## Automated Generation Script

You can create a bash script to generate all icons at once:

```bash
#!/bin/bash
# generate-icons.sh

echo "Generating The Morning You app icons..."

# Check if inkscape is available
if command -v inkscape &> /dev/null; then
    echo "Using Inkscape..."

    inkscape --export-type=png --export-width=1024 --export-height=1024 --export-filename=icon.png app-icon.svg
    inkscape --export-type=png --export-width=1024 --export-height=1024 --export-filename=adaptive-icon.png adaptive-icon.svg
    inkscape --export-type=png --export-width=1080 --export-height=1920 --export-filename=splash-icon.png splash-screen.svg
    inkscape --export-type=png --export-width=96 --export-height=96 --export-filename=notification-icon.png notification-icon.svg
    inkscape --export-type=png --export-width=32 --export-height=32 --export-filename=favicon.png favicon.svg

    echo "All icons generated successfully!"

elif command -v magick &> /dev/null; then
    echo "Using ImageMagick..."

    magick -background transparent app-icon.svg -resize 1024x1024 icon.png
    magick -background transparent adaptive-icon.svg -resize 1024x1024 adaptive-icon.png
    magick -background transparent splash-screen.svg -resize 1080x1920 splash-icon.png
    magick -background transparent notification-icon.svg -resize 96x96 notification-icon.png
    magick -background transparent favicon.svg -resize 32x32 favicon.png

    echo "All icons generated successfully!"

else
    echo "Please install Inkscape or ImageMagick to generate icons automatically."
    echo "Or use online converters as described in ICON_GENERATION.md"
fi
```

Run with: `chmod +x generate-icons.sh && ./generate-icons.sh`

## Validation

After generating icons, verify:

- [ ] All files are created with correct dimensions
- [ ] Icons look crisp and clear at all sizes
- [ ] Colors match the brand identity
- [ ] Transparent backgrounds are preserved where needed
- [ ] File sizes are reasonable (under 100KB each)

## Notes

- The SVG files use The Morning You brand colors and gradients
- Icons are designed to work on dark backgrounds
- The sun/sunrise metaphor is consistent across all assets
- Gradients provide depth and premium feel
- Icons maintain readability at small sizes
