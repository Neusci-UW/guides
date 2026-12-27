# Newt guides

How-to guides for Newt: recording, filtering, plots, statistics, the DataPad's recipes and more.
Read them at https://neusci-uw.github.io/guides/ or in Newt, which bundles this repository as a
submodule at `src/newt/web/static/guides`.

`newt.css`, `fonts/` and `feedback.js` are copies of Newt's own (`src/newt/web/static/`), so the pages
look the same on the web as in the app. A guide's end quiz is read from the Lessons site
(`https://neusci-uw.github.io/lessons/quizzes/<guide>.json`). `thumbs.js` is written by
`python -m newt.guidethumbs` in the Newt repo. `pics.js` draws the guides' still pictures
(`<figure class="pic"><svg data-pic="name">`), each by name; their looks are in `guide.css`.
