# Byte Town

My portfolio, built as a small top-down pixel town you can walk around. Visitors make their own character first (saved in their browser), then walk into buildings and press E on things inside:

| Building | What's inside |
|---|---|
| Will's House | Me, standing by my computer, plus my trainer card, bookshelf, TV, card binder and Byte the cat |
| IT Lab | A creature on a pedestal for each skill, the Tech Dex terminal, a whiteboard with my toolbelt |
| Repo Library | An open book on a table for each GitHub project, plus the librarian |
| Help Desk HQ | Quest board (experience), badge case (certs and awards), a desk for each job |
| Mailbox (outside) | Contact links |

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
js/world.js     town map, buildings and pixel-art drawing
js/interiors.js the inside of each building: rooms, furniture and what each object does
js/main.js      game loop, scenes, input, dialog and windows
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
