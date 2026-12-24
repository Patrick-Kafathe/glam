# Glam By Shirley website

Pages: Home, Our Story, Services, Bridal, Classes, Gallery, Contact, Lashes & Brows, Packages, Gift Vouchers,
Find Your Look, FAQ, Policies, Book.
The admin panel has no link on the website. Open it at `yourdomain.com/admin/` (or `admin/index.html` locally).
The admin password is the one you chose. It is not written here.

## Check first (in the admin)
- Set real prices, and hide pages or delete items you do not offer.
- Read the Policies and Classes text and correct it.

## Option A: PHP web hosting (recommended: bookings are saved in the admin)
1. In cPanel File Manager, upload the zip into `public_html` and extract it (turn on "Show hidden files").
2. Make sure PHP is 7.4 or newer and the `data` and `uploads` folders are writable (755 is usually enough).
3. Turn on SSL so the site opens with https.
4. Open `yourdomain.com/admin/`, log in, and change nothing else. Edits save and go live on their own.
- For email alerts on new bookings, put your address in `notify_email` in `data/config.php`.
- When re-uploading a newer copy, do NOT overwrite your live `data` and `uploads` folders.

## Option B: GitHub Pages (free)
1. Create a repository and upload everything inside this folder (keep `.nojekyll`). You can leave out `api.php` and `data/config.php`; GitHub Pages does not use them.
2. Settings > Pages > Deploy from a branch > `main` / root.
3. Create a fine-grained token (GitHub > Settings > Developer settings) limited to that repository,
   permission "Contents: Read and write".
4. Open `your-site/admin/`, log in, go to Settings, enter `username/repository`, branch and token.
   Edits now commit automatically and appear in a minute or two.

Limits on GitHub Pages: there is no server, so bookings are NOT stored in the admin. The visitor sends the
request to you on WhatsApp (add your number first). The admin login there only hides the screen;
the GitHub token is what protects your site, so never share it or commit it. Changing the password
in the admin works on PHP hosting only.

## Opening it on your computer
1. Extract the zip first (right-click > Extract All). Do not open pages from inside the zip.
2. Double-click `index.html`.
3. For the admin, open `admin/index.html` in Chrome or Edge, log in, then choose the website folder.
   Changes save into the files. You pick the folder again each time you reopen the admin.
4. Edited locally and already hosted? Upload the `data` and `uploads` folders again. This replaces
   edits made online, so edit in one place at a time. Never overwrite `data/bookings.php` or `data/config.php`.
