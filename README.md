# A Cookbook

A digital cookbook that works like a real book. Flip through the pages, read recipes, and add or edit your own. Made as a gift for my mother.

**Open it here:** [A digital cookbook](https://myxghty.github.io/digital-cookbook/)

---

## Features

- It feels like a real book as pages turn in 3D, with page numbers and turn buttons in the corners
- In the content page click any recipe to jump straight to it
- The recipe books covers the title, photo, ingredients and also the procedure
- To add a recipe flip to the last page and click any of the four things to begin adding the recipe
- To edit or delete any recipe click the ✏️ and 🗑️ buttons
- To upload a photo of the finished dish scan the QR code, take a picture, and it appears on the cookbook
- Each person's recipes are saved in their own browser

## How the phone photo works

1. The computer makes a random code and shows a QR code for `upload.html?code=...`.
2. You scan it, and your phone opens the camera page and takes a photo.
3. The phone uploads the photo to Supabase Storage as `<code>.jpg`.
4. The computer checks for that file every 2 seconds, and places it into the cookbook when it arrives.

With the added safety of: Only someone with that exact code can send the photo, and codes expire after 10 minutes.

## How to install

1. Download or clone this repo
2. Open `index.html` in your browser

Everything works without setup except for the phone camera (adding a photo from the computer still works). To turn on the phone camera, refer below.

## Turning on the phone camera

You can use a Supabase project you already have. The photos go in their own bucket, separate from everything else.

1. Open your project at [supabase.com](https://supabase.com) (or make a free one)
2. Storage -> New bucket:
   - name: `cookbook-photos`
   - turn on Public bucket (for the code to actually reach the bucket)
   - file size limit: `5 MB`
   - allowed MIME types: `image/jpeg`
3. SQL Editor, run this so phones are allowed to upload into that bucket:
   ```sql
   create policy "phones can upload cookbook photos"
   on storage.objects for insert to anon
   with check (bucket_id = 'cookbook-photos');
   ```
4. **Project Settings → API Keys**, copy the **Project URL** (from DATA API) and the **publishable key** (from API Keys) into `config.js`
please don't use the secret key as script.js is public

5. Put the site online as the phone cameras feature only works on `https://` sites, not on `localhost`.

## Made with love for
Mother. She's insanely good at cooking and she was complaining about not being able to have a cookbook so I hope this can help with that.
Love you mom.

## AI Disclosure
AI was used for graphics and animation.
---

Made by [Shesanth](https://github.com/myxghty) 