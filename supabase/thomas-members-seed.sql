-- Starting content pulled from thestagesoflove.com/member-portal (Dec 2026).
-- Safe to run once after thomas-members.sql. Workbooks and PDFs are added by Thomas through the admin page.

with p as (
  insert into programs (title, description, sort) values
    ('The Couples Tune Up', 'Eleven short video lessons for the two of you. Start with the introduction.', 1),
    ('Partners for Life', 'Have a binder ready. Print the 24-page workbook and the assignment, one of each per person. Watch the webinar together, then book your private one-on-one session.', 2),
    ('The Heart Path Webinar', 'The Heart Path, Thomas''s step-by-step approach to emotional awareness and lasting change.', 3),
    ('The Emotional Body Webinar Series', '', 4),
    ('The 7 Stages of Love Training Program', '', 5),
    ('The Ritual Book', 'Rituals for the two of you.', 6),
    ('The Couples Coaching Corner', 'Recorded live sessions from the Thursday group.', 7),
    ('Relationship ReFresh', 'Being rewritten by Thomas. Chapters will be added here.', 8)
  returning id, title
)
insert into items (program_id, kind, title, url, sort)
select p.id, 'video', v.title, v.url, v.sort
from p join (values
  ('The Couples Tune Up', 'Conflict', 'https://www.youtube.com/watch?v=2hJkB-ryD10', 5),
  ('The Couples Tune Up', 'Your Superpower', 'https://www.youtube.com/watch?v=nuABnfA7Ubc', 6),
  ('The Couples Tune Up', 'Restoring Love', 'https://www.youtube.com/watch?v=FrjnSPhoysI', 7),
  ('The Couples Tune Up', 'Being Playful', 'https://www.youtube.com/watch?v=48XKNKtJX0E', 9),
  ('The Couples Tune Up', 'Generosity', 'https://www.youtube.com/watch?v=Q_9h8iXypkw', 11),
  ('The Couples Tune Up', 'The Mirror', 'https://www.youtube.com/watch?v=ZBSy7bf9xDI', 12)
) as v(program, title, url, sort) on v.program = p.title;
-- Still to add: Introduction and Welcome, A Partner for Life, Honoring Life Unfolding, A Championship Game, Aliveness
-- (their video links were not readable from the old site), plus every workbook, PDF and webinar recording.
