-- Lets the editor store PDFs (free downloads) next to pictures. Safe to run more than once.
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array['image/webp', 'application/pdf']
where id = 'site-media';
