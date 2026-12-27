-- OPTIONAL, run later: Relationship ReFresh and Partners for Life, matching Thomas's Wix program as of Dec 12 (10 chapters; Partners for Life is Chapter 1).
-- Thomas said these two programs are not up to date yet, so they are NOT in thomas-library-seed.sql.
-- Run once, after thomas-library-seed.sql. Afterwards, edit wording in the admin page.
begin;
insert into items (program_id, kind, title, body, section, lesson, url, file_path, sort)
select (select id from programs where title = $q$Relationship ReFresh$q$ limit 1), v.* from (values
  ($q$text$q$, $q$Instructions$q$, $q$Print the 27-page workbook, one for each person in the couple.
Watch “Partners for Life, Part One” (the webinar) and the short Visualization webinar.
When you have finished the webinars, book your appointment if you have not already.$q$, $q$Chapters$q$, $q$Chapter 1: Bad Relationship Habits$q$, $q$$q$, $q$$q$, 1),
  ($q$video$q$, $q$Partners for Life, Part One webinar$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 1: Bad Relationship Habits$q$, $q$https://www.youtube.com/watch?v=WAtHZMsqpWg$q$, $q$$q$, 2),
  ($q$video$q$, $q$Partners for Life Visualization webinar$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 1: Bad Relationship Habits$q$, $q$https://www.youtube.com/watch?v=gKuR_PLfx-M$q$, $q$$q$, 3),
  ($q$file$q$, $q$Partners for Life workbook (27 pages)$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 1: Bad Relationship Habits$q$, $q$$q$, $q$files/partners-for-life/workbook.pdf$q$, 4),
  ($q$link$q$, $q$Book your appointment$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 1: Bad Relationship Habits$q$, $q$https://thestagesoflove.as.me/schedule/198edafd/?calendarIds=4683026$q$, $q$$q$, 5),
  ($q$text$q$, $q$Instructions$q$, $q$Continue using the worksheets printed from Week One.$q$, $q$Chapters$q$, $q$Chapter 2: Your Deepest Desire$q$, $q$$q$, $q$$q$, 6),
  ($q$video$q$, $q$Your Deepest Desire$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 2: Your Deepest Desire$q$, $q$https://www.youtube.com/watch?v=VJ8xt7L7ef4$q$, $q$$q$, 7),
  ($q$text$q$, $q$Instructions$q$, $q$Continue using the worksheets printed from Week One.$q$, $q$Chapters$q$, $q$Chapter 3: The Unedited Why$q$, $q$$q$, $q$$q$, 8),
  ($q$video$q$, $q$The Unedited Why$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 3: The Unedited Why$q$, $q$https://www.youtube.com/watch?v=79dHW37FPLE$q$, $q$$q$, 9),
  ($q$text$q$, $q$Instructions$q$, $q$Download the worksheet for two.$q$, $q$Chapters$q$, $q$Chapter 4: Ask For What You Want$q$, $q$$q$, $q$$q$, 10),
  ($q$video$q$, $q$Ask For What You Want$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 4: Ask For What You Want$q$, $q$https://www.youtube.com/watch?v=b7ZZ1mIhufM$q$, $q$$q$, 11),
  ($q$link$q$, $q$Worksheet: fill it in online$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 4: Ask For What You Want$q$, $q$worksheet.html?w=ls-ask-for-what-you-want$q$, $q$$q$, 12),
  ($q$text$q$, $q$Instructions$q$, $q$Watch the Mirror webinar and print the worksheet for two.
Decide who will plan the first date. Use the Date Night Project link below to create a date.$q$, $q$Chapters$q$, $q$Chapter 5: The Mirror$q$, $q$$q$, $q$$q$, 13),
  ($q$video$q$, $q$The Mirror$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 5: The Mirror$q$, $q$https://www.youtube.com/watch?v=ZBSy7bf9xDI$q$, $q$$q$, 14),
  ($q$link$q$, $q$Worksheet: fill it in online$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 5: The Mirror$q$, $q$worksheet.html?w=ls-the-mirror$q$, $q$$q$, 15),
  ($q$link$q$, $q$The Date Night Project$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 5: The Mirror$q$, $q$datenight-play.html$q$, $q$$q$, 16),
  ($q$text$q$, $q$Instructions$q$, $q$Print the worksheet for two.
Watch the Feeling Habit webinar.$q$, $q$Chapters$q$, $q$Chapter 6: The Feeling Habit$q$, $q$$q$, $q$$q$, 17),
  ($q$video$q$, $q$The Feeling Habit$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 6: The Feeling Habit$q$, $q$https://www.youtube.com/watch?v=E0h1dcGzOcg$q$, $q$$q$, 18),
  ($q$link$q$, $q$Worksheet: fill it in online$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 6: The Feeling Habit$q$, $q$worksheet.html?w=ls-feeling-habit$q$, $q$$q$, 19),
  ($q$text$q$, $q$Instructions$q$, $q$Print the reflection worksheet, one for each person in the couple.$q$, $q$Chapters$q$, $q$Chapter 7: The Language of Love$q$, $q$$q$, $q$$q$, 20),
  ($q$video$q$, $q$The Language of Love$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 7: The Language of Love$q$, $q$https://www.youtube.com/watch?v=6gUIfNYHjDw$q$, $q$$q$, 21),
  ($q$link$q$, $q$Worksheet: fill it in online$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 7: The Language of Love$q$, $q$worksheet.html?w=ls-language-of-love$q$, $q$$q$, 22),
  ($q$file$q$, $q$The Language of Love podcast (20 min, mp3)$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 7: The Language of Love$q$, $q$$q$, $q$files/relationship-refresh/chapter-7-podcast.mp3$q$, 24),
  ($q$text$q$, $q$Instructions$q$, $q$Print the worksheet for two.
Watch the What We Step Over webinar.$q$, $q$Chapters$q$, $q$Chapter 8: What We Step Over$q$, $q$$q$, $q$$q$, 25),
  ($q$video$q$, $q$What We Step Over$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 8: What We Step Over$q$, $q$https://www.youtube.com/watch?v=c__EngTL-nM$q$, $q$$q$, 26),
  ($q$link$q$, $q$Worksheet: fill it in online$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 8: What We Step Over$q$, $q$worksheet.html?w=ls-what-we-step-over$q$, $q$$q$, 27),
  ($q$video$q$, $q$True Love$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 9: True Love$q$, $q$https://www.youtube.com/watch?v=80e-izk0nko$q$, $q$$q$, 28),
  ($q$link$q$, $q$Worksheet: fill it in online$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 9: True Love$q$, $q$worksheet.html?w=ls-true-love$q$, $q$$q$, 29),
  ($q$text$q$, $q$Instructions$q$, $q$Watch the Protecting the Us webinar.
Print the reflection worksheets for two. There are two: one is for this lesson only, and the second is for the entire program. Do them both after finishing the webinar.$q$, $q$Chapters$q$, $q$Chapter 10: Protecting the Us$q$, $q$$q$, $q$$q$, 30),
  ($q$video$q$, $q$Protecting the Us$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 10: Protecting the Us$q$, $q$https://www.youtube.com/watch?v=ZhbfTZTdjIU$q$, $q$$q$, 31),
  ($q$link$q$, $q$Week 10 worksheet A: fill it in online$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 10: Protecting the Us$q$, $q$worksheet.html?w=ls-protecting-us$q$, $q$$q$, 32),
  ($q$file$q$, $q$Program completion worksheet B (10-week progress)$q$, $q$$q$, $q$Chapters$q$, $q$Chapter 10: Protecting the Us$q$, $q$$q$, $q$files/relationship-refresh/program-completion-worksheet.pdf$q$, 33)
) as v(kind, title, body, section, lesson, url, file_path, sort);
insert into items (program_id, kind, title, body, section, lesson, url, file_path, sort)
select (select id from programs where title = $q$Partners for Life$q$ limit 1), v.* from (values
  ($q$text$q$, $q$Before you begin$q$, $q$Have a binder available.
Print the 27-page workbook, one for each person in the couple.
Watch the Partners for Life webinars in succession, with one week between each.
Upon completion of each webinar, book your private 1-on-1 session if not scheduled already.$q$, $q$$q$, $q$Part One$q$, $q$$q$, $q$$q$, 2),
  ($q$video$q$, $q$Partners for Life, Part One webinar$q$, $q$$q$, $q$$q$, $q$Part One$q$, $q$https://www.youtube.com/watch?v=WAtHZMsqpWg$q$, $q$$q$, 3),
  ($q$video$q$, $q$Partners for Life Visualization webinar$q$, $q$$q$, $q$$q$, $q$Part One$q$, $q$https://www.youtube.com/watch?v=gKuR_PLfx-M$q$, $q$$q$, 4),
  ($q$file$q$, $q$Partners for Life workbook (27 pages)$q$, $q$$q$, $q$$q$, $q$Part One$q$, $q$$q$, $q$files/partners-for-life/workbook.pdf$q$, 5),
  ($q$link$q$, $q$Book your appointment$q$, $q$$q$, $q$$q$, $q$Part One$q$, $q$https://thestagesoflove.as.me/schedule/198edafd/?calendarIds=4683026$q$, $q$$q$, 6),
  ($q$video$q$, $q$Your Deepest Desire webinar$q$, $q$$q$, $q$$q$, $q$Part Two$q$, $q$https://www.youtube.com/watch?v=VJ8xt7L7ef4$q$, $q$$q$, 7),
  ($q$video$q$, $q$The Unedited Why webinar$q$, $q$$q$, $q$$q$, $q$Part Three$q$, $q$https://www.youtube.com/watch?v=79dHW37FPLE$q$, $q$$q$, 8)
) as v(kind, title, body, section, lesson, url, file_path, sort);
commit;
