# Pulak Deb Nath: portfolio

Hugo site using the [Blowfish](https://blowfish.page/) theme. Every push to `main` deploys to
https://pulak5376.github.io/Personal-Portfolio/

## Update the content

The site is one page. All text lives in `data/cv.yaml`: publications, datasets, projects, education, awards.
To change the CV, replace `static/cv.pdf`. The photo is `assets/img/pulak-deb-nath.jpg`.
Colours are at the top of `assets/css/custom.css`.

## Run it locally

Needs Hugo extended 0.172.1 (the version the theme and the workflow use).

    git clone --depth 1 --branch v3.14.0 https://github.com/nunocoracao/blowfish themes/blowfish
    hugo server
