# Notes for Thomas (homepage)

## A short welcome video would help a lot
People choose a coach by his warmth, and right now the page can only tell them he is warm. A 30 to 60 second video of Thomas speaking straight to the camera would do more for bookings than anything else we can add.

- Where it goes: top of the homepage, beside or under the headline. It can also reuse on the About page.
- What to say (suggested, in his own words): who you work with, one line about the couple who almost split and didn't, and an invitation to the free first conversation.
- How to shoot it: phone is fine, held at eye level, in soft natural light near a window, a plain warm background. Sit still, smile, and speak as if to one couple.
- Keep it under a minute. Add captions (we will do that).
- If he is camera shy, a 20 second version is still better than none.

## Other things we need from him
- A seated, natural-light photo of him with a warm smile (the current photo has a neon sculpture behind him).
- Two or three testimonials that describe the BEFORE: what the couple was going through, and what changed. David's story is the model.
- Which package most couples start with, and who Deluxe is for. This lets us add one honest line explaining the highlighted package.
- Length of the complimentary session.
- Cover image for Love Sparks.

## Date Night Project page (check with Thomas)
- Price shown is $75 (regularly $99) plus $9.95 US shipping, taken from his current shop page. Is the sale price still right?
- How should people order? Right now the button says "Ask Thomas how to get it" (goes to Contact). We can add a real checkout later.
- The "3.5 times more likely to report being very happy" line is from his old Date Night Rules page. Does he have a source to name?
- The only product photo we have is a snapshot of four cards. A cleaner photo of the box and the four decks would help.
- Love Bytes Deck One (52 cards, $35) is mentioned at the bottom. Keep it, or drop it?

## Client Library (renamed from Members, Dec 14)
- Loaded from his old site: The Couples Tune Up (all 11 lessons with real videos), The Heart Path (4 parts + worksheet slots), Partners for Life (instructions + workbook slot), The Couples Coaching Corner (6 of the most recent dated recordings), The Ritual Book.
- Still empty (their lessons sit behind a login on Wix): The Emotional Body Webinar Series, The 7 Stages of Love Training Program, Relationship ReFresh chapters. Thomas can add them in the admin page, or send them to us.
- The Coaching Corner has about 60 weekly recordings on the old page. We showed 6. Load all, or only the recent ones?
- Worksheets, the Partners for Life workbook and the Ritual Book are placeholders in the demo. The real files go in when the database is connected.

## 7 Stages of Love Training Program (loaded Dec 14)
- All 8 weeks loaded with his instructions and quotes, plus the file list for each week (manuscripts, audio, summary + quiz, assignments, worksheets).
- The weekly lesson videos are YouTube videos and are all linked in the demo (8 videos, Getting Started plus one per week). Thomas should confirm they are set to unlisted, not private.
- The Webinar Accelerator Series is mentioned in weeks 3 to 7. Is it a separate program? Where do those webinars live?
- The instructions say "go to the membership site and open WEEK THREE" (week 3). That wording needs updating for the new Client Library.

## Demo files
- The 7 Stages worksheets, manuscripts, summaries and assignments (26 PDFs) now open for real in the demo. The 12 audio files are not in the demo (too large); they go into storage when the database is connected.

## Course layout (Dec 14)
- The Client Library now works like Wix courses or Kajabi: a menu on the left (Week One, Week Two...), one page per lesson with the video, notes and ALL the downloads together, and Previous / Mark complete / Next buttons.
- In the admin page each item has two new boxes: Section (like Week One) and Lesson page. Everything with the same lesson name shows on one page.
- Going live: run the updated supabase/thomas-members.sql (adds the two columns) or, if it is already run, add them with: alter table items add column section text not null default '', add column lesson text not null default '';

## Emotional Resolution page (Dec 16)
- New page /emotional-resolution built from his old EmRes page and The Shift. Linked in every footer and from the Couples page. Price $325 (one session plus follow-up; Thomas changed it from $200 on Dec 16) is shown.
- Wording softened on purpose: the old page said one session permanently resolves anxiety, depression and PTSD and that it never returns. The new page says results vary and it is not therapy. Thomas to approve.
- Still open: he loves a testimonial collage at the old /the-quantum-shift page but that page has none (only a photo of a child lifting a wave). Ask him which one he means.
- Still open: other authors books for the Books page, and the font note (he said leave it for now).
