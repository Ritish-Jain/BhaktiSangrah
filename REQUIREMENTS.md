# BhaktiSangrah: Requirements

Based on the concept document "BhaktiSangrah Website Concept" and the earlier answers.

## Vision
A peaceful personal prayer book with no advertisements, for keeping and reading aartis, bhajans, stotras, mantras and chalisas. Reading comes first, phones come first, and anyone with the address can read while only the owner, with the password, can change things. The owner can make it private at any time.

## Feature status

| Feature | Phase | Status |
| --- | --- | --- |
| Prayer library: add, edit, delete, browse by category and by god | 1 | Done |
| Search in titles, lyrics and tags, in Hindi or English letters | 1 | Done |
| Reader: text size, line spacing, Hindi first with a button for English letters, optional meaning | 1 | Done |
| Add and edit, behind the password, with preview, tags, language, and MP3, PDF and picture uploads | 1 | Done |
| Owner login | 1 | Done, with a password |
| Daily puja and other puja sequences, with previous and next | 2 | Done |
| Favourites, recently read, resume reading | 2 | Done |
| Auto-scroll with speed, full screen, keep screen awake | 2 | Done |
| Four themes: Traditional, Dark, Minimal, Granth | 2 | Done |
| Offline reading, installable on a phone | 3 | Done. Needs an https address |
| Audio: MP3 upload or YouTube link | 3 | Done. Audio needs internet |
| Sync of favourites, position and settings between devices | 3 | Done. Needs the site to be online |
| Backup and restore | 3 | Done. Uploaded files are copied separately |
| Draft of English letters from Hindi | 4 | Done, with spelling rules. Must be reviewed |
| Text from PDF or pictures | 4 | Not built. Needs an outside service |
| AI translation and spelling suggestions | 4 | Not built. Needs an outside service |

## Differences from the concept document
- **Technology.** The document recommends React, Spring Boot, PostgreSQL and AWS, and says these are not final decisions. This version uses Node.js with its built-in SQLite database. For one owner it does the same job with one small program, no packages to install and much lower hosting cost.
- **Login.** A password is used in place of Google Sign-In, which first needs a Google Cloud project and a web address.
- **Browse by god** is kept from the original idea, next to the categories in the document.

## Content rules
- Check drafts, and any text copied from elsewhere, line by line before saving.
- Before opening the site to the public, keep only recordings, pictures and PDFs you own or have permission to share.

## Still to decide
Web address (domain) and hosting.
