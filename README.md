# Landslide Slim website

Static site, no build step. Text lives in `content/*.json`; edit it at `/admin` or directly in GitHub.

## Put it online

1. GitHub: New repository, name `landslide-slim-website`, Public. Click "uploading an existing file" and drag in everything INSIDE this folder (not the folder itself), then Commit changes.
2. Netlify (sign up with GitHub): import the repository, build command empty, publish directory `.`, Deploy. If Netlify shows the project as private, choose to publish it.
3. Netlify: set the site name to `landslide-slim`. If it is taken, use another name.
4. Netlify: Forms, enable form detection, trigger one deploy, add your e-mail under Form notifications.
5. GitHub: Settings, Developer settings, OAuth Apps, New OAuth App. Callback URL: `https://api.netlify.com/auth/done`. Put the Client ID and secret in Netlify under OAuth, provider GitHub. Never put the secret in this repository.
6. In `admin/config.yml` replace `YOUR-GITHUB-NAME` with your GitHub user name.
7. Open `/admin` and log in with GitHub.

## Good to know

- Netlify's free plan has 300 credits a month and each live update costs 15, so about 20 updates at most. Group your edits.
- Installers go in GitHub Releases, not here. Paste the link in the panel under Downloads.
- For a DOI, upload the installer and manuals to Zenodo by hand. The automatic GitHub link would archive only this website.
- Own domain: landslide-slim.com is already set in `admin/config.yml`. Set the same address as Homepage URL in the GitHub OAuth App.
