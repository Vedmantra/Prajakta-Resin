# Prajkta Resin World (HTML / CSS / JS + a small PHP admin)

No build step. The pages are plain HTML/CSS/JS; products come from a small PHP API and are managed at `/admin/`. Needs PHP 8 with the GD extension (Hostinger has both).

## Pages

- `index.html`: Home: photo hero (photos in `images/`), our courses and the 4 newest products
- `products.html`: all pieces, with category filters (`?c=jewellery` etc.)
- `product.html?slug=…`: product page (photos, size, colour, name/letter, gift box, quantity, bag)
- `courses.html`: both masterclasses, comparison, syllabus and the enquiry form (sends to the studio app; `ENQUIRY_API` in `js/data.js`)
- `course.html?c=offline` / `?c=online`: one masterclass on its own, with the same enquiry form
- `404.html`: not found
- `admin/`: add, edit and delete products and categories (password protected)

## Files

- `css/global.css`: tokens, header, footer, buttons, bag drawer and toast. Each page also has its own CSS file.
- `js/data.js`: phone number, product loading/helpers, courses and SVG paths
- `js/components.js`: shared SVG art, product cards, header, footer, the bag (saved in localStorage) and the toast
- `js/home.js`, `js/products.js`, `js/product.js`, `js/courses.js`: one script per page
- `api/lib.php`: shared PHP (data files, login, photo resizing, the colour palette admins pick from)
- `api/products.php`: the public product list the pages load
- `store/`: **the admin's data** — `products.json`, `categories.json`, `admin.json` (password) and `uploads/` (photos). Created automatically on first visit.

Orders go to WhatsApp 7387017361 (`PHONE` in `js/data.js`). Course enquiries go to the studio app (`ENQUIRY_API` in `js/data.js`).

## Deploying to Hostinger

**Never delete or upload the `store/` folder.** It holds every product and photo the admin added.

1. In File Manager, select everything in `public_html` except `store/` and delete it.
2. Upload the new files, without your local `store/` folder.

The first time: open `yoursite.com/admin/` straight after uploading and set the admin password (the first visitor sets it). Forgot the password? Delete `store/admin.json` in File Manager and set a new one at `/admin/`.

Back up now and then: right-click `store/` → Compress → download the zip.

## Testing on your PC

```
C:\xampp\php\php.exe -S localhost:8000 -d extension=gd -d upload_max_filesize=20M -d post_max_size=100M
```

Run it in this folder, then open http://localhost:8000 (site) and http://localhost:8000/admin/. Local products live in your local `store/` and never reach the live site.
