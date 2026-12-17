# भक्ति संग्रह · Bhakti Sangrah

A prayer book for aartis, chalisas, bhajans, stotras and mantras.
Features and status are in [REQUIREMENTS.md](REQUIREMENTS.md).

## Run it on your computer

Needs Node.js 22.13 or newer. There is nothing else to install.

    npm run set-password     (first time only: choose your password)
    npm start

Open http://localhost:4321. While it runs, changes to the program are picked up by themselves.

Press Ctrl+C to stop. Forgot the password? Run `npm run set-password` again.

## Add content

Press **Add** on the home page, or the pencil on any prayer to change it. Enter your password once, and you stay
logged in on that device until you log out in Settings. Use **Preview** to check before saving.

- Leave an empty line between verses.
- Start a line with `#` to make it a heading, for example `# दोहा`.
- **Make a draft from the lyrics** writes the English letters for you. Check every line.
- Change the daily puja under Settings, **Puja sequences**.

## Who can open it

Anyone with the address can read. Only you, with the password, can change things. To make it private, go to Settings, **Privacy and backup**.

## Backup

**Privacy and backup** downloads one file with all the text, sequences and favourites. It does not
hold MP3s, pictures or PDFs. For a full copy, stop the site and copy the whole `data` folder.

## Put it online

Choose a host that runs Node.js **and** has a persistent disk. Without one, your content is
erased whenever the host restarts. Start command: `npm run serve`. Settings (environment variables):

| Name | Value |
| --- | --- |
| `HOST` | `0.0.0.0` |
| `DATA_DIR` | A folder on the persistent disk, such as `/data` |
| `ADMIN_PASSWORD` | A long password (replaces `npm run set-password`) |
| `SITE_URL` | Your address, such as `https://example.com`, for search engines |
| `TRUST_PROXY` | `1` if the host puts its own proxy in front, as most do |
| `PORT` | Usually set by the host |

For free hosting, alwaysdata.com fits: its free plan has a 1 GB disk that is kept, and runs Node.js sites. Add a
site of type Node.js there with the command `node /home/<account>/bhakti/server.mjs`, Node.js 22.13 or newer,
and `TRUST_PROXY=1`. It supplies `HOST` and `PORT` itself. Free hosts such as Render and Vercel do not keep
the disk, so added prayers would be lost.

Use https, which most hosts provide. Offline reading works only over https.
