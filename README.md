# Portfolio: Layers

**[Open the site](https://pheartex.github.io/portfolio-layers/en/)** · [Türkçe](https://pheartex.github.io/portfolio-layers/)

An earlier version of my portfolio, built on one idea: every piece of work is made of layers. The name splits into one layer for each project. Each project then opens as four layers, from raw data to the finished work, and closes into a single picture as you scroll.

![The name split into eight neon layers, each linked to a project](docs/home.jpg)

- **The layers are real.** They were made from each project's own data
- **Nothing is drawn while the page is still.** A frame is only drawn when something changes
- **No libraries.** 8 KB of code when compressed
- **Prints as a one-page CV**

## Run it

You need Node.js.

```
npm install
npm run dev
```

On Windows you can also double-click `Baslat.bat`. `npm run build` writes the finished site to `yayin/`; the `gh-pages` branch holds that folder.

All text is in `icerik.js`, in Turkish and English; both pages are generated from it. The scripts that produced the layer images are not included.

Names and comments in the code are in Turkish. The ideas, scope and testing are mine; the code is AI-assisted (Claude Code).

My current portfolio is at [pheartex.github.io](https://pheartex.github.io/en/).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). Terrain: Copernicus DEM GLO-30, © DLR and Airbus, ESA. Typeface: Geologica (SIL OFL).
