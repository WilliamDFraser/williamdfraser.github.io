# Byte Town

My portfolio, built as a small top-down pixel town you can walk around. Each building holds part of my work:

| Building | What's inside |
|---|---|
| Home | About me |
| IT Lab | Skills (the Tech Dex) and toolbelt |
| Repo Library | GitHub projects |
| Help Desk HQ | Experience, education, certifications and awards |
| Mailbox | Contact links |

Live at **https://williamdfraser.github.io**

## Controls

| Key | Action |
|---|---|
| WASD / arrow keys | Walk |
| E / Space | Talk, read, open |
| Q / Esc | Close |
| M | Town map |

On phones, use the on-screen pad and the Q / E buttons, or the Fast Travel buttons under the screen.

## How it's built

Plain HTML, CSS and JavaScript modules. No build step, no frameworks, no image files: every sprite is drawn with rectangles on a `<canvas>`.

```
index.html      page layout
css/style.css   styles
js/content.js   all the text: profile, skills, projects, badges, experience, contact
js/world.js     tile map, buildings and pixel-art drawing
js/main.js      game loop, input, dialog and building windows
```

To change what the site says, edit `js/content.js`.

## Run it locally

The scripts are ES modules, so open the site through a local server rather than double-clicking `index.html`:

```powershell
npx serve .
```

or

```powershell
python -m http.server 8000
```

## Hosting

GitHub Pages serves the `main` branch of this repo. Pushing to `main` updates the live site within a minute or two.
