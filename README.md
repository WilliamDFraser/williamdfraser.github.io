# Byte Town

My portfolio, built as a small top-down pixel town you can walk around. Visitors make their own character first (saved in their browser), then walk into buildings and press E on things inside:

| Building | What's inside |
|---|---|
| Will's House | Me, standing by my computer, plus my trainer card, bookshelf, TV, card binder and my dog Buddie |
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

There's also a **[Quick view](https://williamdfraser.github.io/quick/)** page with everything on one scroll, for anyone who'd rather read than play.

## How it's built

The site is built by **Jekyll**, the static site generator GitHub Pages runs. All the portfolio content lives in YAML files under `_data/`, and Jekyll uses it in two places:

- `quick/index.html` is a Liquid template that renders every section as plain HTML.
- `js/data.js` is a Liquid template that turns the same YAML into a JavaScript module for the game.

So one edit to a YAML file updates both the game and the Quick view. The game itself is plain JavaScript modules with no frameworks and no image files: every sprite is drawn with rectangles on a `<canvas>`.

```
_config.yml        site settings (title, links, asset version)
_data/             all the content: profile, skills, projects, experience, contact
_layouts/default.html  shared page shell: head, header, navigation, footer
index.html         the game page
quick/index.html   the one-page Quick view
css/style.css      styles
js/data.js         _data/ as a JavaScript module (built by Jekyll)
js/content.js      maps the data for the game, plus the game's dialog lines
js/world.js        town map, buildings and pixel-art drawing
js/interiors.js    the inside of each building: rooms, furniture and what each object does
js/title.js        the title screen
js/main.js         game loop, scenes, input, dialog and windows
```

To change what the site says, edit the files in `_data/`. After changing CSS or JS, bump `asset_version` in `_config.yml` so browsers fetch the new files.

## Run it locally

With Ruby installed:

```powershell
gem install bundler jekyll
```

```powershell
jekyll serve
```

Then open http://localhost:4000.

## Hosting

GitHub Pages builds the `main` branch with Jekyll. Pushing to `main` updates the live site within a minute or two.
