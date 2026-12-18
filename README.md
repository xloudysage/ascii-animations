# charcoal

Turn a photo into ASCII art using your own words. Zoom out to see the image, then zoom in to read the text.

![Charcoal editor showing a moonlit landscape rendered in characters](docs/editor.png)

**v0.1.0** works with still images. Video and animation are on the [roadmap](CHECKLIST.md).

## Try it locally

Clone the [repository](https://github.com/xloudysage/ascii-animations) and start the editor with Node.js 22 or newer. There are no npm packages to install.

```sh
git clone https://github.com/xloudysage/ascii-animations.git
cd ascii-animations
npm start
```

Open [localhost on port 4173](http://127.0.0.1:4173/) and choose **Try sample**. To use your own photo, drag it into the window, paste it or select **Open image**.

For an offline copy, run `npm run build` and open `dist/charcoal.html` directly in your browser. The file includes the editor, font and worker.

## Make a portrait out of words

1. Choose the **Poetry** preset and enter a short phrase. Add a trailing space so repeated phrases stay separate.
2. Start with **Density** at 100. Raise it for finer detail or lower it for larger, more legible letters.
3. Choose **Original RGB** to keep the photo’s colours. Use **Compare** to drag a divider across the original and the artwork.
4. Zoom in to read the phrase. **Fit** brings the whole portrait back into view without rearranging the letters.
5. Select **Export**. Choose PNG to preserve the appearance or TXT to keep just the characters.

## Choose how the letters form the image

In **Classic ASCII**, select **Custom text** to try all four placement modes.

| Mode | How it works |
| --- | --- |
| Luminance | Measures how much ink each character uses, then chooses a character for each cell’s brightness. |
| Sequential | Repeats your text in order and keeps letters more visible in midtones than Hybrid does. |
| Hybrid | Repeats your text in order and scales opacity directly with the tone of each cell. The Poetry preset uses this mode. |
| Random | Picks characters using a seed. Reuse the same seed and starting settings to reproduce a result. |

The editor includes 12 styles and 13 presets. Try **Braille** for fine detail, **Edge outlines** for contours or **Newspaper** for halftone dots. Some styles use their own marks and disable character settings that would have no effect.

Press **B** to compare, **R** to randomise or **?** to see all shortcuts.

## File formats

Open PNG, JPEG, WebP, BMP and GIF images. GIFs use the first frame only. AVIF support depends on your browser.

| Export | What you get |
| --- | --- |
| PNG | A lossless image with optional transparency. |
| JPEG or WebP | An image with adjustable quality. JPEG flattens transparency. WebP requires browser encoding support. |
| TXT | A plain character grid with spaces and line breaks. Colour and opacity are lost. |
| HTML | A standalone page with the rendered image and expandable text. |
| SVG | Scalable text and shapes. The appearance can change if the viewer lacks the selected font. |

## Privacy and limits

Charcoal processes images in your browser. It has no accounts, analytics or media uploads.

**Saved presets include your custom text.** Charcoal stores them in local browser storage, and exported preset JSON includes the same text. Presets omit the original image, edit history and font files. Export your artwork before closing the editor.

Grids are limited to 2.4 million cells and raster exports to 100 megapixels. Your device may reach its limits sooner. Reduce **Density** if the preview slows down.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Run the core tests. |
| `npm run test:browser` | Build and test the standalone editor in Edge or Chromium. Set `CHROME_PATH` if the browser is installed elsewhere. |
| `npm run build` | Generate the standalone HTML file. |

For GitHub Pages, publish the repository root containing `index.html`. The editor uses relative paths so it can run under a project subdirectory.

See the [changelog](CHANGELOG.md) for implemented features and the [development checklist](CHECKLIST.md) for planned work and testing.

## Credits

[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) © 2020 The JetBrains Mono Project Authors. The bundled font is distributed under the [SIL Open Font License 1.1](assets/fonts/OFL.txt).
