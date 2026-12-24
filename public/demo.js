/* DEMO MODE: makes the quiz email, contact form, members area and admin page work with no server.
   It answers the same /api calls in the browser and keeps fake data in this browser only (localStorage).
   Nothing is sent anywhere. To use real services later, set window.TK_DEMO = false before this file loads. */
(() => {
  if (window.TK_DEMO === false) return;
  const KEY = 'tk_demo_db_v20';
  const uid = () => 'id' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const iso = (d = 0) => new Date(Date.now() - d * 864e5).toISOString();

  // ---------- fake starting data ----------
  function seed() {
    const P = (title, description, sort) => ({ id: uid(), title, description, sort });
    const heart = P('The Heart Path Webinar', 'A four-part webinar series. Watch each part, then complete its reflection worksheet.', 1);
    const body = P('The Emotional Body Webinar Series', 'A series of recorded webinars.', 6);
    const ls = P('Love Sparks Webinars', 'Seventeen short webinars from Thomas\u2019s book Love Sparks. Watch each one, then fill in its reflection worksheet right here.', 4);
    const pfl = P('Partners for Life', 'Have a binder ready. Print the 27-page workbook, one for each person. Watch the webinars in order, one week apart, then book your private one-on-one session.', 2);
    const seven = P('The 7 Stages of Love Training Program', 'An eight-week program: explore the seven stages of love as a framework for understanding yourself and your relationship. About one hour a week, together.', 5);
    const ritual = P('The Ritual Book', 'Your guide to creating rituals together.', 7);
    const tune = P('The Couples Tune Up', 'Short video lessons for the two of you. Start with the introduction.', 8);
    const corner = P('The Couples Coaching Corner', 'Recordings of the live Thursday sessions, 5:30 to 6:00 PM Pacific.', 9);
    const ref = P('Relationship ReFresh', 'Your 90-day program. Ten chapters, with a manuscript and assignment for the first seven, plus fillable reflection worksheets.', 3);
    const it = (p, kind, title, o = {}) => ({ id: uid(), program_id: p.id, kind, title, body: '', url: '', file_path: '', ...o });
    const items = [
      it(tune, 'video', 'Introduction and Welcome (Watch First)', { url: 'https://www.youtube.com/watch?v=nFIga8Phnws', sort: 1 }),
      it(tune, 'video', 'A Partner for Life', { url: 'https://www.youtube.com/watch?v=gA0iLLMjf8w', sort: 2 }),
      it(tune, 'video', 'Honoring Life Unfolding', { url: 'https://www.youtube.com/watch?v=eKF39JtHugg', sort: 3 }),
      it(tune, 'video', 'A Championship Game', { url: 'https://www.youtube.com/watch?v=2YOk-JuP61U', sort: 4 }),
      it(tune, 'video', 'Conflict', { url: 'https://www.youtube.com/watch?v=2hJkB-ryD10', sort: 5 }),
      it(tune, 'video', 'Your Superpower', { url: 'https://www.youtube.com/watch?v=nuABnfA7Ubc', sort: 6 }),
      it(tune, 'video', 'Restoring Love', { url: 'https://www.youtube.com/watch?v=FrjnSPhoysI', sort: 7 }),
      it(tune, 'video', 'Being Playful', { url: 'https://www.youtube.com/watch?v=48XKNKtJX0E', sort: 8 }),
      it(tune, 'video', 'Aliveness', { url: 'https://www.youtube.com/watch?v=1-8XGJGL29A', sort: 9 }),
      it(tune, 'video', 'Generosity', { url: 'https://www.youtube.com/watch?v=Q_9h8iXypkw', sort: 10 }),
      it(tune, 'video', 'The Mirror', { url: 'https://www.youtube.com/watch?v=ZBSy7bf9xDI', sort: 11 }),
      it(tune, 'text', 'This week\u2019s practice', { body: 'Choose one small moment each day to stop and listen before you answer. Notice what you want to say, and say it a little more slowly.', sort: 12 }),
      it(heart, 'video', 'The Heart Path, part one', { url: 'https://www.youtube.com/watch?v=oabY7gRpbBM', sort: 1 }),
      it(heart, 'link', 'Part 1 worksheet: fill it in online', { url: 'worksheet.html?w=heart-path-1', sort: 2 }),
      it(heart, 'video', 'The Heart Path, part two', { url: 'https://www.youtube.com/watch?v=s8n3b8jhzsU', sort: 3 }),
      it(heart, 'link', 'Part 2 worksheet: fill it in online', { url: 'worksheet.html?w=heart-path-2', sort: 4 }),
      it(heart, 'video', 'The Heart Path, part three', { url: 'https://www.youtube.com/watch?v=mJ64pWOKKu8', sort: 5 }),
      it(heart, 'link', 'Part 3 worksheet: fill it in online', { url: 'worksheet.html?w=heart-path-3', sort: 6 }),
      it(heart, 'video', 'The Heart Path, part four', { url: 'https://www.youtube.com/watch?v=IzNSTyfLhmM', sort: 7 }),
      it(heart, 'link', 'Part 4 worksheet: fill it in online', { url: 'worksheet.html?w=heart-path-4', sort: 8 }),
      it(pfl, 'text', 'Before you begin', { body: 'Have a binder available. Print the 27-page workbook, one for each person in the couple. Watch the Partners for Life webinars in order, one week apart. After each webinar, book your private one-on-one session if it is not already scheduled.', sort: 1 }),
      it(pfl, 'file', 'Partners for Life Workbook (27 pages)', { file_path: 'files/partners-for-life/workbook.pdf', sort: 2 }),
      it(pfl, 'file', 'Partners for Life Manuscript', { file_path: 'files/partners-for-life/manuscript.pdf', sort: 3 }),
      it(pfl, 'link', 'Partners for Life Assignment (fill it in online)', { url: 'worksheet.html?w=as-pfl-1', sort: 4 }),
      it(pfl, 'file', 'Assessment Questions for Couples', { file_path: 'files/partners-for-life/assessment-questions-for-couples.pdf', sort: 5 }),
      it(seven, 'text', 'Week 1: Get Started', { body: '1. Complete the “Getting Started” video.\n2. Download and print the 3 worksheets, one copy for each partner.\n3. Fill in the 3 foundational worksheets in the Worksheets tab (each partner), or print them from Resources, and email your answers to Thomas@TheStagesofLove.com.\n4. Download and print the Ritual Book and develop two new rituals for you and your partner.', sort: 1 }),
      it(seven, 'video', 'Getting Started video (5 min)', { url: 'https://www.youtube.com/watch?v=GZoK2W2ibvA', sort: 1.25 }),
      it(seven, 'file', 'Foundational Worksheet 1', { file_path: 'files/7-stages/week-1-foundational-worksheet-1.pdf', sort: 2 }),
      it(seven, 'file', 'Foundational Worksheet 2', { file_path: 'files/7-stages/week-1-foundational-worksheet-2.pdf', sort: 3 }),
      it(seven, 'file', 'Foundational Worksheet 3', { file_path: 'files/7-stages/week-1-foundational-worksheet-3.pdf', sort: 4 }),
      it(seven, 'text', 'Week 2: H.I.G.H. (Stage 1)', { body: 'Do these together this week:\n1. Read the Stage One manuscript, or listen to the audio, once on your own (13 minutes), then out loud together (13 minutes). The goal is three full exposures to the material.\n2. Watch the video (19 minutes).\n3. Fill in the assignment and the summary and quiz in the Worksheets tab (each partner), or print the PDFs from Resources. Then email your answers (a download, picture or scan) to Thomas@TheStagesofLove.com.\n4. Join the Q and A call Saturday morning at 9 am Pacific. The Zoom information is in your emails (check spam).\n\n“Everything in life exists in stages. Take notice. Rarely, if ever, have we considered our relationship in a specific stage. But when you do, you will have access to a brighter and more manageable future.”', sort: 5 }),
      it(seven, 'video', 'Stage 1 video', { url: 'https://www.youtube.com/watch?v=C6dl1oCKnWo', sort: 2.25 }),
      it(seven, 'file', 'Stage 1 Manuscript (PDF)', { file_path: 'files/7-stages/week-2-stage-1-manuscript.pdf', sort: 6 }),
      it(seven, 'link', 'Listen: Stage 1 manuscript audio', { url: 'https://drive.google.com/file/d/1HuVTh4QOdht2eu3yijY-oYKHw8rdqLAZ/view', sort: 7 }),
      it(seven, 'file', 'Stage 1 Summary + Quiz', { file_path: 'files/7-stages/week-2-stage-1-summary-quiz.pdf', sort: 8 }),
      it(seven, 'link', 'Stage 1 Assignment (fill it in online)', { url: 'worksheet.html?w=as-stage-1', sort: 9 }),
      it(seven, 'link', 'Listen: Stage 1 module audio', { url: 'https://drive.google.com/file/d/1EgSXuSA7DGbZowQXFVexKO9RSWgV1eBn/view', sort: 10 }),
      it(seven, 'text', 'Week 3: The “Coming Down” or “Pulling Away” Stage (Stage 2)', { body: 'Do these together this week:\n1. Read the Stage Two manuscript, or listen to the audio, once on your own (13 minutes), then out loud together (13 minutes). The goal is three full exposures to the material.\n2. Watch the video (19 minutes).\n3. If you are signed up for the Webinar Accelerator Series, do the first webinar this week.\n4. Fill in the assignment and the summary and quiz in the Worksheets tab (each partner), or print the PDFs from Resources. Then email your answers (a download, picture or scan) to Thomas@TheStagesofLove.com.\n5. Join the Q and A call Saturday morning at 9 am Pacific. The Zoom information is in your emails (check spam).\n\n“Like a home has a hallway or two, stage two is the hallway into you and your partner’s success.”', sort: 11 }),
      it(seven, 'video', 'Stage 2 video', { url: 'https://www.youtube.com/watch?v=9M57IeYz5Us', sort: 3.25 }),
      it(seven, 'file', 'Stage 2 Manuscript (PDF)', { file_path: 'files/7-stages/week-3-stage-2-manuscript.pdf', sort: 12 }),
      it(seven, 'link', 'Listen: Stage 2 manuscript audio', { url: 'https://drive.google.com/file/d/1zuytO2Civ6g-1qq_ii6eg1votOas24TL/view', sort: 13 }),
      it(seven, 'file', 'Stage 2 Summary + Quiz', { file_path: 'files/7-stages/week-3-stage-2-summary-quiz.pdf', sort: 14 }),
      it(seven, 'link', 'Stage 2 Assignment (fill it in online)', { url: 'worksheet.html?w=as-stage-2', sort: 15 }),
      it(seven, 'link', 'Listen: Stage 2 module audio', { url: 'https://drive.google.com/file/d/1M_2xf7-A-ohsoYnTcrKmI3pr3ZAHbsWI/view', sort: 16 }),
      it(seven, 'text', 'Week 4: The “Reality” or “Choice” Stage (Stage 3)', { body: 'Do these together this week:\n1. Read the Stage Three manuscript, or listen to the audio, once on your own (24 minutes), then out loud together (24 minutes). The goal is three full exposures to the material.\n2. Watch the video (6:23 minutes).\n3. If you are signed up for the Webinar Accelerator Series, do the second webinar this week.\n4. Fill in the assignment and the summary and quiz in the Worksheets tab (each partner), or print the PDFs from Resources. Then email your answers (a download, picture or scan) to Thomas@TheStagesofLove.com.\n5. Join the Q and A call Saturday morning at 9 am Pacific. The Zoom information is in your emails (check spam).\n\n“Our lives are full of choices, have you noticed? Stage three is the choice stage, the stage where you will fully choose your partner and the couple you are forming.”', sort: 17 }),
      it(seven, 'video', 'Stage 3 video', { url: 'https://www.youtube.com/watch?v=rYAQ0ghyLes', sort: 4.25 }),
      it(seven, 'file', 'Stage 3 Manuscript (PDF)', { file_path: 'files/7-stages/week-4-stage-3-manuscript.pdf', sort: 18 }),
      it(seven, 'link', 'Listen: Stage 3 manuscript audio', { url: 'https://drive.google.com/file/d/1pvwWZW4MCAGfdJ4SZOqX6WoxCvzgN3Yy/view', sort: 19 }),
      it(seven, 'file', 'Stage 3 Summary + Quiz', { file_path: 'files/7-stages/week-4-stage-3-summary-quiz.pdf', sort: 20 }),
      it(seven, 'link', 'Stage 3 Assignment (fill it in online)', { url: 'worksheet.html?w=as-stage-3', sort: 21 }),
      it(seven, 'link', 'Listen: Stage 3 module audio', { url: 'https://drive.google.com/file/d/1ENZSZwsswvnkU3VwWUvmKBcGb9G1eKnS/view', sort: 22 }),
      it(seven, 'text', 'Week 5: The Brain Dance (Stage 4)', { body: 'Do these together this week:\n1. Read the Stage Four manuscript, or listen to the audio, once on your own (14 minutes), then out loud together (14 minutes). The goal is three full exposures to the material.\n2. Watch the video (17 minutes).\n3. Fill in the assignment and the summary and quiz in the Worksheets tab (each partner), or print the PDFs from Resources. Then email your answers (a download, picture or scan) to Thomas@TheStagesofLove.com.\n4. Join the Q and A call Saturday morning at 9 am Pacific. The Zoom information is in your emails (check spam).', sort: 23 }),
      it(seven, 'video', 'Stage 4 video', { url: 'https://www.youtube.com/watch?v=mXs8Tmlcwik', sort: 5.25 }),
      it(seven, 'file', 'Stage 4 Manuscript (PDF)', { file_path: 'files/7-stages/week-5-stage-4-manuscript.pdf', sort: 24 }),
      it(seven, 'link', 'Listen: Stage 4 manuscript audio', { url: 'https://drive.google.com/file/d/1bmIbK2T-j3z1-2HLyHvezYo_QJfeTT7p/view', sort: 25 }),
      it(seven, 'file', 'Stage 4 Summary + Quiz', { file_path: 'files/7-stages/week-5-stage-4-summary-quiz.pdf', sort: 26 }),
      it(seven, 'link', 'Stage 4 Assignment (fill it in online)', { url: 'worksheet.html?w=as-stage-4', sort: 27 }),
      it(seven, 'link', 'Listen: Stage 4 module audio', { url: 'https://drive.google.com/file/d/1bRrm2foVDo1gSBcRQAFwr2wYBal9VyD3/view', sort: 28 }),
      it(seven, 'text', 'Week 6: The Co-Creating Stage (Stage 5)', { body: 'Do these together this week:\n1. Read the Stage Five manuscript, or listen to the audio, once on your own (8 minutes), then out loud together (8 minutes). The goal is three full exposures to the material.\n2. Watch the video (12 minutes).\n3. If you are signed up for the Webinar Accelerator Series, do the third webinar this week.\n4. Fill in the assignment and the summary and quiz in the Worksheets tab (each partner), or print the PDFs from Resources. Then email your answers (a download, picture or scan) to Thomas@TheStagesofLove.com.\n5. Join the Q and A call Saturday morning at 9 am Pacific. The Zoom information is in your emails (check spam).\n\n“Something is always occupying your time, we are always doing something. In this stage, you will have realizations of what matters to you most.”', sort: 29 }),
      it(seven, 'video', 'Stage 5 video', { url: 'https://www.youtube.com/watch?v=HxlqcrRdoiU', sort: 6.25 }),
      it(seven, 'file', 'Stage 5 Manuscript (PDF)', { file_path: 'files/7-stages/week-6-stage-5-manuscript.pdf', sort: 30 }),
      it(seven, 'link', 'Listen: Stage 5 manuscript audio', { url: 'https://drive.google.com/file/d/1vDJcJaea7A4XfdngfpfopL-qVrwkzGbk/view', sort: 31 }),
      it(seven, 'file', 'Stage 5 Summary + Quiz', { file_path: 'files/7-stages/week-6-stage-5-summary-quiz.pdf', sort: 32 }),
      it(seven, 'link', 'Stage 5 Assignment (fill it in online)', { url: 'worksheet.html?w=as-stage-5', sort: 33 }),
      it(seven, 'link', 'Listen: Stage 5 module audio', { url: 'https://drive.google.com/file/d/1yeNgqeHSlA3xz8Xd-AdbqYbTCc8Vl92v/view', sort: 34 }),
      it(seven, 'text', 'Week 7: The Itch & The Awakening (Stages 6 and 7)', { body: 'Do these together this week:\n1. Read the Stage Six and Seven manuscript, or listen to the audio, once on your own (10 minutes), then out loud together (10 minutes). The goal is three full exposures to the material.\n2. Watch the video (12 minutes).\n3. If you are signed up for the Webinar Accelerator Series, do the fourth webinar this week.\n4. Fill in the assignment and the summary and quiz in the Worksheets tab (each partner), or print the PDFs from Resources. Then email your answers (a download, picture or scan) to Thomas@TheStagesofLove.com.\n5. Join the Q and A call Saturday morning at 9 am Pacific. The Zoom information is in your emails (check spam).\n\n“Stage six is the internal battleground and stage seven is a new awakening.”', sort: 35 }),
      it(seven, 'video', 'Stages 6 and 7 video', { url: 'https://www.youtube.com/watch?v=nDJu538sKKE', sort: 7.25 }),
      it(seven, 'file', 'Stage 6 and 7 Manuscript (PDF)', { file_path: 'files/7-stages/week-7-stage-6-and-7-manuscript.pdf', sort: 36 }),
      it(seven, 'link', 'Listen: Stage 6 and 7 manuscript audio', { url: 'https://drive.google.com/file/d/1HeaIeMMnos40QXxRsaVNr-eMQc2RIRFb/view', sort: 37 }),
      it(seven, 'file', 'Stage 6 and 7 Summary', { file_path: 'files/7-stages/week-7-stage-6-and-7-summary.pdf', sort: 38 }),
      it(seven, 'link', 'Stage 6 and 7 Assignment (fill it in online)', { url: 'worksheet.html?w=as-stage-6-7', sort: 39 }),
      it(seven, 'link', 'Listen: Stage 6 and 7 module audio', { url: 'https://drive.google.com/file/d/1cxAsf4ePehFhc4P3aISFnoBbU7LxBsnz/view', sort: 40 }),
      it(seven, 'text', 'Week 8: Completion', { body: 'Fill in the three foundational worksheets again in the Worksheets tab (each partner), or print them from Resources, and email your answers to Thomas@TheStagesofLove.com. You may want to review parts of the study program or revisit the webinars. Then book your included private session from the button at the bottom of the page.', sort: 41 }),
      it(seven, 'video', 'Week 8 video', { url: 'https://www.youtube.com/watch?v=ppLrO-j2OMA', sort: 8.25 }),
      it(seven, 'file', 'Foundational Worksheet 1', { file_path: 'files/7-stages/week-8-foundational-worksheet-1.pdf', sort: 42 }),
      it(seven, 'file', 'Foundational Worksheet 2', { file_path: 'files/7-stages/week-8-foundational-worksheet-2.pdf', sort: 43 }),
      it(seven, 'file', 'Foundational Worksheet 3', { file_path: 'files/7-stages/week-8-foundational-worksheet-3.pdf', sort: 44 }),
      it(seven, 'file', 'Week 8 Resources', { file_path: 'files/7-stages/week-8-week-8-resources.pdf', sort: 45 }),
      it(ritual, 'link', 'The Ritual Book (PDF)', { url: 'https://drive.google.com/file/d/11z7tC5b8Nefrn42DcZf5swEcLaHkKImT/view', sort: 1 }),
      it(corner, 'video', 'Coaching Corner, July 24, 2021', { url: 'https://www.youtube.com/watch?v=XnmAtLSsI1o', sort: 1 }),
      it(corner, 'video', 'Coaching Corner, July 17, 2021', { url: 'https://www.youtube.com/watch?v=BbECAcSoMKQ', sort: 2 }),
      it(corner, 'video', 'Coaching Corner, July 10, 2021', { url: 'https://www.youtube.com/watch?v=_MKwKU2Wja0', sort: 3 }),
      it(corner, 'video', 'Coaching Corner, July 3, 2021', { url: 'https://www.youtube.com/watch?v=9QP-BScvZzc', sort: 4 }),
      it(corner, 'video', 'Coaching Corner, June 26, 2021', { url: 'https://www.youtube.com/watch?v=BCbRqh0CN0M', sort: 5 }),
      it(corner, 'video', 'Coaching Corner, June 19, 2021', { url: 'https://www.youtube.com/watch?v=SZ5FCz3Zxr0', sort: 6 }),
      it(corner, 'video', 'Coaching Corner, June 12, 2021', { url: 'https://www.youtube.com/watch?v=_uhRfpkM0Ys', sort: 7 }),
      it(corner, 'video', 'Coaching Corner, June 5, 2021', { url: 'https://www.youtube.com/watch?v=hzimtOL8naw', sort: 8 }),
      it(corner, 'video', 'Coaching Corner, May 29, 2021', { url: 'https://www.youtube.com/watch?v=EYCmHBheCj0', sort: 9 }),
      it(corner, 'video', 'Coaching Corner, May 22, 2021', { url: 'https://www.youtube.com/watch?v=AjbhCGpd2oA', sort: 10 }),
      it(corner, 'video', 'Coaching Corner, May 8, 2021', { url: 'https://www.youtube.com/watch?v=L4DDy-GuMlY', sort: 11 }),
      it(corner, 'video', 'Coaching Corner, May 1, 2021', { url: 'https://www.youtube.com/watch?v=nWNe9q7Qy9w', sort: 12 }),
      it(corner, 'video', 'Coaching Corner, April 24, 2021', { url: 'https://www.youtube.com/watch?v=1Kld-vDQzpY', sort: 13 }),
      it(corner, 'video', 'Coaching Corner, April 17, 2021', { url: 'https://www.youtube.com/watch?v=5GBQXiQSHuA', sort: 14 }),
      it(corner, 'video', 'Coaching Corner, April 10, 2021', { url: 'https://www.youtube.com/watch?v=v61ajGKIoJo', sort: 15 }),
      it(corner, 'video', 'Coaching Corner, April 3, 2021', { url: 'https://www.youtube.com/watch?v=84pa3cMnBHI', sort: 16 }),
      it(ref, 'text', 'Welcome', { body: 'Plan on about 45 to 90 minutes a week outside your sessions. Each chapter has a video, and most have a manuscript to read and an assignment. The reflection worksheets are fillable right here.', sort: 1, section: '', lesson: 'Start here' }),
    ];
    // ---- Love Sparks webinars: video + fillable worksheet, in Thomas's order ----
    [['Trust', 'PoIRzuGMoyY', 'ls-trust'], ['Conscious Commitment', '1cGU3CVLnbA', 'ls-conscious-commitment'], ['Bad Relationship Habits', 'K9vahGHK4Z4', 'ls-bad-habits'], ['Underneath Our Stories', 'zrf6OZRG6Ws', 'ls-underneath-stories'], ['The Resentful Yes', 'estzssgpXjU', 'ls-resentful-yes'], ['The Power Pause', 'MTJQxp0r8Wo', 'ls-power-pause'], ['Protecting the Us', 'ZhbfTZTdjIU', 'ls-protecting-us'], ['True Love', '80e-izk0nko', 'ls-true-love'], ['The Language of Love', '6gUIfNYHjDw', 'ls-language-of-love'], ['The Feeling Habit', 'E0h1dcGzOcg', 'ls-feeling-habit'], ['Ask for What You Want', 'b7ZZ1mIhufM', 'ls-ask-for-what-you-want'], ['Why', 'vqHQ-PSDXMo', 'ls-why'], ['What We Step Over', 'c__EngTL-nM', 'ls-what-we-step-over'], ['The Do-Over Game', '_2RbqDVYSoM', 'ls-do-over-game'], ['Your Deepest Desire', '0_2H3XaLjt0', 'ls-deepest-desire'], ['The Mirror', 'ZBSy7bf9xDI', 'ls-the-mirror'], ['What They No Longer Tell You', 'RcmdmJU_jYA', 'ls-why-they-no-longer-tell-you']].forEach(([t, v, w], n) => {
      items.push(it(ls, 'video', t, { url: 'https://www.youtube.com/watch?v=' + v, sort: n * 2 + 1, section: '', lesson: t }), it(ls, 'link', t + ' worksheet: fill it in online', { url: 'worksheet.html?w=' + w, sort: n * 2 + 2, section: '', lesson: t }));
    });
    // ---- Relationship ReFresh: ten chapters ----
    const RR = 'files/relationship-refresh/';
    const rr = (section, lesson, list) => list.forEach(([kind, title, v], k) => items.push(it(ref, kind, title, { ...(kind === 'file' ? { file_path: RR + v } : kind === 'link' ? { url: v } : kind === 'video' ? { url: 'https://www.youtube.com/watch?v=' + v } : {}), sort: 10 + items.length, section, lesson })));
    rr('Chapters', "Chapter 1: Bad Relationship Habits", [["video","Partners for Life, Part One webinar","WAtHZMsqpWg"],["video","Visualization webinar","gKuR_PLfx-M"],["file","Partners for Life workbook (27 pages)","../partners-for-life/workbook.pdf"],["link","Worksheet: fill it in online","worksheet.html?w=ls-bad-habits"],["link","Worksheet: fill it in online","worksheet.html?w=ls-do-over-game"]]);
    rr('Chapters', "Chapter 2: Your Deepest Desire", [["video","Your Deepest Desire","VJ8xt7L7ef4"],["link","Worksheet: fill it in online","worksheet.html?w=ls-deepest-desire"]]);
    rr('Chapters', "Chapter 3: The Unedited Why", [["video","The Unedited Why","79dHW37FPLE"],["link","Worksheet: fill it in online","worksheet.html?w=ls-why"]]);
    rr('Chapters', "Chapter 4: Ask For What You Want", [["video","Ask For What You Want","b7ZZ1mIhufM"],["link","Worksheet: fill it in online","worksheet.html?w=ls-ask-for-what-you-want"]]);
    rr('Chapters', "Chapter 5: The Mirror", [["video","The Mirror","ZBSy7bf9xDI"],["link","Worksheet: fill it in online","worksheet.html?w=ls-the-mirror"],["file","The Mirror manuscript","chapter-5-manuscript.pdf"]]);
    rr('Chapters', "Chapter 6: The Feeling Habit", [["video","The Feeling Habit","E0h1dcGzOcg"],["link","Worksheet: fill it in online","worksheet.html?w=ls-feeling-habit"]]);
    rr('Chapters', "Chapter 7: The Language of Love", [["video","The Language of Love","6gUIfNYHjDw"],["link","Worksheet: fill it in online","worksheet.html?w=ls-language-of-love"],["file","The Language of Love participant workbook","language-of-love-workbook.pdf"]]);
    rr('Chapters', "Chapter 8: What We Step Over", [["video","What We Step Over","c__EngTL-nM"],["link","Worksheet: fill it in online","worksheet.html?w=ls-what-we-step-over"]]);
    rr('Chapters', "Chapter 9: True Love", [["video","True Love","80e-izk0nko"],["link","Worksheet: fill it in online","worksheet.html?w=ls-true-love"]]);
    rr('Chapters', "Chapter 10: Protecting the Us", [["video","Protecting the Us","ZhbfTZTdjIU"],["link","Week 10 worksheet A: fill it in online","worksheet.html?w=ls-protecting-us"],["file","Program completion worksheet B (10-week progress)","program-completion-worksheet.pdf"]]);
    rr('Chapters', 'Chapter 1: Bad Relationship Habits', [['link', 'Listen: Chapter 1 audio', 'https://drive.google.com/file/d/18Gpb-h5r1nmzqx5J873-FNtw4cqvlhFK/view'], ['file', 'Chapter 1 manuscript', 'module-1-manuscript.pdf'], ['file', 'Relationship ReFresh Workbook', 'workbook.pdf'], ['link', 'Chapter 1 assignment (fill it in online)', 'worksheet.html?w=as-rr-1']]);
    rr('Chapters', 'Chapter 2: Your Deepest Desire', [['link', 'Listen: The WHY podcast', 'https://drive.google.com/file/d/1xPReZbNZbR_QGEZ6imKf1-pY2aLpwinP/view'], ['file', 'Chapter 2 manuscript', 'module-2-manuscript.pdf'], ['link', 'Chapter 2 assignment (fill it in online)', 'worksheet.html?w=as-rr-2']]);
    rr('Chapters', 'Chapter 3: The Unedited Why', [['link', 'Listen: The Full Moments podcast', 'https://drive.google.com/file/d/1kmemirphQTayuqR2Hx2Wxeq3OnsfJRGZ/view'], ['link', 'Chapter 3 assignment (fill it in online)', 'worksheet.html?w=as-rr-3']]);
    rr('Chapters', 'Chapter 4: Ask For What You Want', [['link', 'Listen: The Language of Love podcast', 'https://drive.google.com/file/d/1wc1RhoVpT1M4wn0GHDMKoNwBZ5O8IUyQ/view'], ['file', 'Chapter 4 manuscript', 'module-4-manuscript.pdf'], ['file', 'Full Moments', 'module-4-full-moments.pdf'], ['link', 'Chapter 4 assignment (fill it in online)', 'worksheet.html?w=as-rr-4']]);
    rr('Chapters', 'Chapter 5: The Mirror', [['link', 'Listen: The Trustworthiness podcast', 'https://drive.google.com/file/d/179ddijMeoCmZPIuRGm1LPzJf8t33_pZ0/view'], ['file', 'Chapter 5 manuscript', 'module-5-manuscript.pdf'], ['link', 'Chapter 5 assignment (fill it in online)', 'worksheet.html?w=as-rr-5']]);
    rr('Chapters', 'Chapter 6: The Feeling Habit', [['link', 'Listen: The Heart podcast', 'https://drive.google.com/file/d/1_oDXYwjW9Ka50_rLsdL0wy44v-F6T4h1/view'], ['file', 'Chapter 6 manuscript', 'module-6-manuscript.pdf'], ['link', 'Chapter 6 assignment (fill it in online)', 'worksheet.html?w=as-rr-6']]);
    rr('Chapters', 'Chapter 7: The Language of Love', [['file', 'Chapter 7 manuscript', 'module-7-manuscript.pdf'], ['file', 'Foundational worksheets', 'module-7-foundational-worksheets.pdf'], ['link', 'Chapter 7 assignment (fill it in online)', 'worksheet.html?w=as-rr-7']]);
    // ---- The Emotional Body Webinar Series (from the old Wix site) ----
    items.push(it(body, 'video', "The Emotional Body", { url: 'https://www.youtube.com/watch?v=LLDFkuRvNBs', body: "Get a clear and deep understanding of yourself and how love works. Be yourself, more often, so you have more peace of mind more often. Allow your partner to be who they really are and who they want to be.", sort: 1, section: '', lesson: 'Webinar 1: ' + "The Emotional Body" }), it(body, 'file', "The Emotional Body (PDF)", { file_path: 'files/emotional-body/1-the-emotional-body.pdf', sort: 2, section: '', lesson: 'Webinar 1: ' + "The Emotional Body" }));
    items.push(it(body, 'video', "The Theme of Your Life", { url: 'https://www.youtube.com/watch?v=JeA4oQa8f4Y', body: "Learn how relationships actually work. Uncover the biggest secret about how you relate to yourself and your partner, and have life and relationships exactly the way you want them to be.", sort: 4, section: '', lesson: 'Webinar 2: ' + "The Theme of Your Life" }), it(body, 'file', "The Theme of Your Life (PDF)", { file_path: 'files/emotional-body/2-the-theme-of-your-life.pdf', sort: 5, section: '', lesson: 'Webinar 2: ' + "The Theme of Your Life" }));
    items.push(it(body, 'video', "The Core Competencies: The Sweet Spot and Communication", { url: 'https://www.youtube.com/watch?v=90IEkO0U9FY', body: "How the Core Competencies work and how to implement them. Learn about the sweet spot for effortless communication, and expand your love in new and fun ways.", sort: 7, section: '', lesson: 'Webinar 3: ' + "The Core Competencies: The Sweet Spot and Communication" }), it(body, 'file', "The Core Competencies: The Sweet Spot and Communication (PDF)", { file_path: 'files/emotional-body/3-core-competencies-sweet-spot-and-communication.pdf', sort: 8, section: '', lesson: 'Webinar 3: ' + "The Core Competencies: The Sweet Spot and Communication" }));
    items.push(it(body, 'video', "The Core Competencies: Relationships and Awareness", { url: 'https://www.youtube.com/watch?v=d5mASpnqKiA', body: "The final core competencies, based on the relationship cycles. Be able to withstand anything that comes your way. Make your mind and your heart bulletproof.", sort: 10, section: '', lesson: 'Webinar 4: ' + "The Core Competencies: Relationships and Awareness" }), it(body, 'file', "The Core Competencies: Relationships and Awareness (PDF)", { file_path: 'files/emotional-body/4-core-competencies-relationships-and-awareness.pdf', sort: 11, section: '', lesson: 'Webinar 4: ' + "The Core Competencies: Relationships and Awareness" }));
    items.push(it(heart, 'file', 'The Heart Path workbook (PDF)', { file_path: 'files/heart-path/workbook.pdf', sort: 0, section: '', lesson: 'Start here: workbook' }));
    // group items into lessons (like a course): section = the week or module, lesson = one page
    const WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
    let sec = 'Week One', les = 'Get Started', n7 = 0;
    items.filter(i => i.program_id === seven.id).forEach(i => {
      const m = i.title.match(/^Week (\d): (.*)$/);
      if (m) { sec = 'Week ' + WORDS[+m[1] - 1]; les = m[2].replace(/\s*\(Stages?[^)]*\)\s*$/, ''); i.title = 'Instructions'; }
      i.section = sec; i.lesson = les; i.sort = ++n7;
    });
    items.filter(i => i.program_id === heart.id).forEach(i => { if (/workbook/i.test(i.title)) { i.section = ''; i.lesson = 'Start here: workbook'; return; } const m = i.title.match(/part (one|two|three|four)|Part (\d)/i); const k = m ? (m[2] ? WORDS[+m[2] - 1] : m[1][0].toUpperCase() + m[1].slice(1)) : ''; i.section = ''; i.lesson = 'Part ' + k; });
    items.filter(i => i.program_id === pfl.id).forEach(i => { i.section = ''; i.lesson = 'Start here'; });
    items.forEach(i => { if (i.section === undefined) { i.section = ''; i.lesson = i.title; } });
    const C = (name, code, pids, note, last, active = true) => ({ id: uid(), name, code, active, note, last_seen: last, created_at: iso(40), pids });
    const clients = [
      C('Maria and David', 'HEART-1234', [heart, body, pfl, seven, ritual, tune, corner, ref, ls], 'Started in October. Meets Thursdays.', iso(1)),
      C('Sam and Alex', 'LOVE-5821', [tune], 'Referred by a friend.', iso(6)),
      C('Priya and Tom', 'GRACE-3047', [tune, pfl, heart, corner, seven], 'Deluxe package.', iso(2)),
      C('Karen', 'BLOOM-7712', [heart, body, ritual], 'Individual client.', iso(20)),
      C('Lee and Jordan', 'PATH-2290', [ref], 'Finished in September.', iso(60), false),
    ];
    const done = (ci, names) => names.forEach((t, n) => { const i = items.find(x => x.title === t); if (i) progress.push({ client_id: clients[ci].id, item_id: i.id, opened_at: iso(5 - n), done_at: iso(4 - n) }); });
    const progress = [];
    done(0, ['Introduction and Welcome (Watch First)', 'A Partner for Life', 'Before you begin']);
    done(1, ['Introduction and Welcome (Watch First)']);
    done(2, ['Introduction and Welcome (Watch First)', 'A Partner for Life', 'Honoring Life Unfolding', 'Conflict', 'Before you begin', 'Partners for Life Workbook']);
    progress.push({ client_id: clients[0].id, item_id: items.find(x => x.title === 'Your Superpower').id, opened_at: iso(1), done_at: null });
    const cp = []; clients.forEach(c => c.pids.forEach(pid => cp.push({ client_id: c.id, program_id: pid.id }))); clients.forEach(c => delete c.pids);
    // ---- every fillable form has a printable PDF under Resources, and every PDF that has a fillable version links to it ----
    const WP = 'files/webinars/', HP = 'files/heart-path/', SP = 'files/7-stages/', RP = 'files/relationship-refresh/', PP = 'files/partners-for-life/';
    const PDF = { 'heart-path-1': [['The Small Self (printable PDF)', HP + 'part-1-worksheet.pdf']], 'heart-path-2': [['Open or Closed? (printable PDF)', HP + 'part-2-worksheet.pdf']], 'heart-path-3': [['The Event, Story, and Grip (printable PDF)', HP + 'part-3-worksheet.pdf']], 'heart-path-4': [['The Picture / What Is Here (printable PDF)', HP + 'part-4-worksheet.pdf']],
      'ls-trust': [['The Trust Bridge (printable PDF)', WP + 'trust.pdf']], 'ls-conscious-commitment': [['The Commitment Test (printable PDF)', WP + 'conscious-commitment.pdf']], 'ls-bad-habits': [['Spot the Habit (printable PDF)', WP + 'bad-relationship-habits.pdf']], 'ls-underneath-stories': [['Underneath Our Stories (printable PDF)', WP + 'underneath-our-stories.pdf']], 'ls-resentful-yes': [['The Resentful Yes (printable PDF)', WP + 'the-resentful-yes.pdf']], 'ls-power-pause': [['The Power Pause (printable PDF)', WP + 'the-power-pause.pdf']], 'ls-protecting-us': [['Protecting the Us (printable PDF)', WP + 'protecting-the-us.pdf']], 'ls-true-love': [['True Love (printable PDF)', WP + 'true-love.pdf']], 'ls-language-of-love': [['The Language of Love (printable PDF)', WP + 'the-language-of-love.pdf']], 'ls-feeling-habit': [['The Feeling Habit, part A (printable PDF)', WP + 'the-feeling-habit-a.pdf'], ['The Feeling Habit, part B (printable PDF)', WP + 'the-feeling-habit-b.pdf']], 'ls-ask-for-what-you-want': [['Ask for What You Want (printable PDF)', WP + 'ask-for-what-you-want.pdf']], 'ls-why': [['Your Real Why (printable PDF)', WP + 'why.pdf']], 'ls-what-we-step-over': [['What We Step Over (printable PDF)', WP + 'what-we-step-over.pdf']], 'ls-do-over-game': [['The Do-Over Game (printable PDF)', WP + 'do-over-game.pdf']], 'ls-deepest-desire': [['Your Deepest Desire (printable PDF)', WP + 'your-deepest-desire.pdf']], 'ls-the-mirror': [['The Mirror (printable PDF)', WP + 'the-mirror.pdf']], 'ls-why-they-no-longer-tell-you': [['What They No Longer Tell You (printable PDF)', WP + 'why-they-no-longer-tell-you.pdf']],
      'as-stage-1': [['Stage 1 Assignment (printable PDF)', SP + 'week-2-stage-1-assignment.pdf']], 'as-stage-2': [['Stage 2 Assignment (printable PDF)', SP + 'week-3-stage-2-assignment.pdf']], 'as-stage-3': [['Stage 3 Assignment (printable PDF)', SP + 'week-4-stage-3-assignment.pdf']], 'as-stage-4': [['Stage 4 Assignment (printable PDF)', SP + 'week-5-stage-4-assignment.pdf']], 'as-stage-5': [['Stage 5 Assignment (printable PDF)', SP + 'week-6-stage-5-assignment.pdf']], 'as-stage-6-7': [['Stage 6 and 7 Assignment (printable PDF)', SP + 'week-7-stage-6-and-7-assignment.pdf']],
      'as-pfl-1': [['Partners for Life Assignment (printable PDF)', PP + 'assignment.pdf']] };
    for (let n = 1; n <= 7; n++) PDF['as-rr-' + n] = [['Chapter ' + n + ' Assignment (printable PDF)', RP + 'module-' + n + '-assignment.pdf']];
    const FILL = {}; const fl = (paths, list) => [].concat(paths).forEach(p => { FILL[p] = list; });
    fl(SP + 'week-1-foundational-worksheet-1.pdf', [['Foundational Worksheet 1', 'fw-1']]); fl(SP + 'week-1-foundational-worksheet-2.pdf', [['Foundational Worksheet 2', 'fw-2']]); fl(SP + 'week-1-foundational-worksheet-3.pdf', [['Foundational Worksheet 3', 'fw-3']]);
    fl(SP + 'week-8-foundational-worksheet-1.pdf', [['Foundational Worksheet 1', 'fw-8-1']]); fl(SP + 'week-8-foundational-worksheet-2.pdf', [['Foundational Worksheet 2', 'fw-8-2']]); fl(SP + 'week-8-foundational-worksheet-3.pdf', [['Foundational Worksheet 3', 'fw-8-3']]);
    fl(SP + 'week-2-stage-1-summary-quiz.pdf', [['Stage 1 Summary + Quiz', 'sq-stage-1']]); fl(SP + 'week-3-stage-2-summary-quiz.pdf', [['Stage 2 Summary + Quiz', 'sq-stage-2']]); fl(SP + 'week-4-stage-3-summary-quiz.pdf', [['Stage 3 Summary + Quiz', 'sq-stage-3']]); fl(SP + 'week-5-stage-4-summary-quiz.pdf', [['Stage 4 Summary + Quiz', 'sq-stage-4']]); fl(SP + 'week-6-stage-5-summary-quiz.pdf', [['Stage 5 Summary + Quiz', 'sq-stage-5']]); fl(SP + 'week-7-stage-6-and-7-summary.pdf', [['Stage 6 and 7 Summary', 'sq-stage-6-7']]);
    fl([PP + 'workbook.pdf', RP + '../partners-for-life/workbook.pdf', RP + 'workbook.pdf'], [['Partners for Life Workbook', 'pfl-workbook']]);
    fl(RP + 'module-7-foundational-worksheets.pdf', [['Foundational Worksheet 1', 'fw-1'], ['Foundational Worksheet 2', 'fw-2'], ['Foundational Worksheet 3', 'fw-3']]);
    fl(RP + 'program-completion-worksheet.pdf', [['Program completion Worksheet B (10-week progress)', 'rr-completion-b']]);
    const extra = [], seen = new Set(items.filter(i => i.kind === 'link').map(i => i.program_id + '|' + i.lesson + '|' + i.url));
    items.slice().forEach(i => {
      const m = (i.url || '').match(/worksheet\.html\?w=([\w-]+)/);
      if (i.kind === 'link' && m && PDF[m[1]]) PDF[m[1]].forEach(([t, p], k) => extra.push({ ...i, id: uid(), kind: 'file', title: t, url: '', file_path: p, sort: i.sort + 0.5 + k / 10 }));
      if (i.kind === 'file' && FILL[i.file_path]) FILL[i.file_path].forEach(([t, w], k) => { const key = i.program_id + '|' + i.lesson + '|worksheet.html?w=' + w; if (seen.has(key)) return; seen.add(key); extra.push({ ...i, id: uid(), kind: 'link', title: t + ' (fill it in online)', url: 'worksheet.html?w=' + w, file_path: '', sort: i.sort + 0.2 + k / 10 }); });
    });
    items.push(...extra);
    return { programs: [heart, body, pfl, seven, ritual, tune, corner, ref, ls], items, clients, client_programs: cp, progress };
  }
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.programs) return d; } catch { /* fresh */ } const d = seed(); save(d); return d; };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));

  // ---------- the same actions the real server answers ----------
  const WORDS = ['HEART', 'LOVE', 'SPARK', 'TRUST', 'GRACE', 'BLOOM', 'LIGHT', 'JOY', 'HOME', 'PATH'];
  const newCode = d => { for (;;) { const c = WORDS[Math.floor(Math.random() * WORDS.length)] + '-' + (1000 + Math.floor(Math.random() * 9000)); if (!d.clients.some(x => x.code === c)) return c; } };
  // Custom worksheets Thomas builds in the admin. Kinds: text (one line), long (paragraph), grid (rows x columns), info (words only).
  const cleanList = (a, max, len) => (Array.isArray(a) ? a : []).slice(0, max).map(x => str(x, len)).filter(Boolean);
  function cleanDef(d) {
    if (!d || typeof d !== 'object') return null;
    const title = str(d.title, 120); if (!title) return null;
    const seen = new Set(); let n = 0;
    const sections = (Array.isArray(d.sections) ? d.sections : []).slice(0, 30).map(s => {
      s = s || {};
      const fields = (Array.isArray(s.fields) ? s.fields : []).slice(0, 60).map(f => {
        f = f || {};
        const kind = ['text', 'long', 'info', 'grid'].includes(f.kind) ? f.kind : 'long';
        let id = String(f.id || '').replace(/[^\w]/g, '').slice(0, 40);
        if (!id || seen.has(id)) id = 'q' + Date.now().toString(36) + (n++);
        seen.add(id);
        if (kind === 'info') { const text = str(f.text, 2000); return text ? { id, kind, text } : null; }
        const label = str(f.label, 400); if (!label) return null;
        const o = { id, kind, label }; if (f.hint) o.hint = str(f.hint, 300);
        if (kind === 'grid') { o.rowLabel = str(f.rowLabel, 30); o.rows = cleanList(f.rows, 20, 60); o.cols = cleanList(f.cols, 6, 80); if (!o.rows.length || !o.cols.length) return null; }
        return o;
      }).filter(Boolean);
      return { title: str(s.title, 160), intro: str(s.intro, 1500), fields };
    }).filter(s => s.title || s.fields.length);
    if (!sections.length) return null;
    return { title, eyebrow: str(d.eyebrow, 120) || 'Worksheet', sub: str(d.sub, 300), sections };
  }
  const slug = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36) || 'worksheet';
  const ok = o => [200, { ok: true, ...o }];
  const bad = (code, error) => [code, { ok: false, error }];
  const norm = c => String(c || '').toUpperCase().replace(/\s+/g, '');
  const str = (v, n) => String(v ?? '').trim().slice(0, n);
  const next = arr => (arr.length ? Math.max(...arr.map(x => x.sort)) + 1 : 1);
  const progOf = (d, cid, iid) => d.progress.find(p => p.client_id === cid && p.item_id === iid);

  function members(b, token) {
    const d = load();
    const role = token === 'demo-admin' ? { r: 'admin' } : /^demo-client:/.test(token || '') ? { r: 'client', cid: token.split(':')[1] } : null;
    switch (b.action) {
      case 'login': {
        const c = d.clients.find(x => x.code === norm(b.code));
        if (!c || !c.active) return bad(401, 'That code was not recognized. Please check it and try again.');
        c.last_seen = iso(); save(d); return ok({ name: c.name, token: 'demo-client:' + c.id });
      }
      case 'library': {
        const c = role?.r === 'client' && d.clients.find(x => x.id === role.cid);
        if (!c || !c.active) return bad(401, 'Please enter your code again.');
        const ids = new Set(d.client_programs.filter(l => l.client_id === c.id).map(l => l.program_id));
        return ok({ name: c.name, programs: d.programs.filter(p => ids.has(p.id)).sort((a, b) => a.sort - b.sort).map(p => ({
          id: p.id, title: p.title, description: p.description,
          items: d.items.filter(i => i.program_id === p.id).sort((a, b) => a.sort - b.sort).map(i => ({ id: i.id, kind: i.kind, title: i.title, body: i.body, url: i.kind === 'file' ? '' : i.url, hasFile: i.kind === 'file' || !!i.file_path, section: i.section || '', lesson: i.lesson || '', done: !!progOf(d, c.id, i.id)?.done_at }))
        })) });
      }
      case 'open': case 'done': {
        const c = role?.r === 'client' && d.clients.find(x => x.id === role.cid);
        if (!c) return bad(401, 'Please enter your code again.');
        const i = d.items.find(x => x.id === b.item); if (!i) return bad(404, 'Not found');
        if (!d.client_programs.some(l => l.client_id === c.id && l.program_id === i.program_id)) return bad(403, 'Not available');
        let p = progOf(d, c.id, i.id); if (!p) { p = { client_id: c.id, item_id: i.id, opened_at: iso(), done_at: null }; d.progress.push(p); }
        if (b.action === 'done') p.done_at = b.done ? iso() : null;
        c.last_seen = iso(); save(d);
        if (b.action === 'done') return ok({});
        if (i.file_path && /^files\//.test(i.file_path)) return ok({ url: i.file_path }); if (i.file_path) { const html = '<!doctype html><meta charset="utf-8"><title>' + i.title + '</title><body style="font:18px Georgia;max-width:34rem;margin:4rem auto"><h1>' + i.title + '</h1><p>This is a placeholder in the demo. In the real Client Library, Thomas\u2019s workbook or PDF opens here.</p>'; return ok({ url: URL.createObjectURL(new Blob([html], { type: 'text/html' })) }); }
        return ok({ url: i.url });
      }
      case 'ws_get': case 'ws_all': case 'ws_save': {
        const c = role?.r === 'client' && d.clients.find(x => x.id === role.cid);
        if (!c) return bad(401, 'Please enter your code again.');
        d.ws = d.ws || [];
        if (b.action === 'ws_all') return ok({ answers: Object.fromEntries(d.ws.filter(x => x.client_id === c.id).map(x => [x.worksheet_id, x.answers])) });
        const w = String(b.w || ''); if (!/^[\w-]{1,60}$/.test(w)) return bad(400, 'Unknown worksheet.');
        const ex = d.ws.find(x => x.client_id === c.id && x.worksheet_id === w);
        if (b.action === 'ws_get') return ok({ answers: ex ? ex.answers : null });
        const a = {}; Object.entries(b.answers || {}).forEach(([k, v]) => { if (k === '__ts') a.__ts = Number(v) || 0; else if (/^[\w.\-]{1,80}$/.test(k) && typeof v === 'string') a[k] = v.slice(0, 6000); });
        const row = { client_id: c.id, worksheet_id: w, answers: a, done: !!a.__done, updated_at: iso() };
        if (ex) Object.assign(ex, row); else d.ws.push(row);
        save(d); return ok({});
      }
      case 'ws_defs': return ok({ defs: d.wdefs || {} });
      case 'admin_login': return b.password === 'demo' ? ok({ token: 'demo-admin' }) : bad(401, 'That password is not right.');
    }
    if (role?.r !== 'admin') return bad(401, 'Please sign in.');
    switch (b.action) {
      case 'overview': return ok({ programs: [...d.programs].sort((a, b) => a.sort - b.sort), items: d.items, clients: d.clients.map(c => {
        const pids = d.client_programs.filter(l => l.client_id === c.id).map(l => l.program_id);
        const mine = d.items.filter(i => pids.includes(i.program_id)); const pr = d.progress.filter(p => p.client_id === c.id);
        const times = [c.last_seen, ...pr.flatMap(p => [p.opened_at, p.done_at])].filter(Boolean).sort();
        return { ...c, program_ids: pids, total: mine.length, done: mine.filter(i => pr.some(p => p.item_id === i.id && p.done_at)).length, last_active: times[times.length - 1] || null,
          status: Object.fromEntries(pr.map(p => [p.item_id, { opened: !!p.opened_at, done: !!p.done_at, at: p.done_at || p.opened_at }])) };
      }) });
      case 'ws_overview': return ok({ rows: (d.ws || []).map(x => ({ client_id: x.client_id, client: (d.clients.find(c => c.id === x.client_id) || {}).name || 'Unknown', worksheet_id: x.worksheet_id, done: x.done, updated_at: x.updated_at, answered: Object.entries(x.answers).filter(([k, v]) => !k.startsWith('__') && k !== 'name' && k !== 'date' && String(v).trim()).length })).sort((p, q) => String(q.updated_at).localeCompare(String(p.updated_at))) });
      case 'wsdef_save': {
        const def = cleanDef(b.def); if (!def) return bad(400, 'Please give the worksheet a title and at least one question.');
        let id = String(b.id || ''); if (!/^c-[\w-]{1,56}$/.test(id)) id = 'c-' + slug(def.title) + '-' + Math.random().toString(36).slice(2, 6);
        d.wdefs = d.wdefs || {}; d.wdefs[id] = def; save(d); return ok({ id, def });
      }
      case 'wsdef_delete': { if (d.wdefs) delete d.wdefs[String(b.id || '')]; save(d); return ok({}); }
      case 'ws_view': { const x = (d.ws || []).find(y => y.client_id === b.client_id && y.worksheet_id === b.w); return ok({ answers: x ? x.answers : null, updated_at: x ? x.updated_at : null }); }
      case 'save_program': {
        const title = str(b.title, 160); if (!title) return bad(400, 'Please give the program a name.');
        if (b.id) { Object.assign(d.programs.find(p => p.id === b.id) || {}, { title, description: str(b.description, 2000) }); save(d); return ok({ id: b.id }); }
        const p = { id: uid(), title, description: str(b.description, 2000), sort: next(d.programs) }; d.programs.push(p); save(d); return ok({ id: p.id });
      }
      case 'delete_program': d.items = d.items.filter(i => i.program_id !== b.id); d.client_programs = d.client_programs.filter(l => l.program_id !== b.id); d.programs = d.programs.filter(p => p.id !== b.id); save(d); return ok({});
      case 'save_item': {
        const kinds = ['video', 'file', 'audio', 'text', 'link']; const title = str(b.title, 200);
        if (!kinds.includes(b.kind) || !title) return bad(400, 'Please choose a type and give it a title.');
        const row = { kind: b.kind, title, body: str(b.body, 6000), url: str(b.url, 600), file_path: str(b.file_path, 300), section: str(b.section, 120), lesson: str(b.lesson, 160) };
        if ((b.kind === 'video' || b.kind === 'link') && !/^https?:\/\//i.test(row.url) && !(b.kind === 'link' && /^worksheet\.html\?w=[\w-]+$/.test(row.url))) return bad(400, 'Please paste a full link starting with https://');
        if (b.id) { Object.assign(d.items.find(i => i.id === b.id) || {}, row); save(d); return ok({ id: b.id }); }
        const it = { id: uid(), program_id: b.program_id, ...row, sort: next(d.items.filter(i => i.program_id === b.program_id)) }; d.items.push(it); save(d); return ok({ id: it.id });
      }
      case 'delete_item': d.progress = d.progress.filter(p => p.item_id !== b.id); d.items = d.items.filter(i => i.id !== b.id); save(d); return ok({});
      case 'reorder': { const arr = b.table === 'programs' ? d.programs : d.items; (b.ids || []).forEach((id, n) => { const r = arr.find(x => x.id === id); if (r) r.sort = n + 1; }); save(d); return ok({}); }
      case 'upload_url': return ok({ path: 'demo/' + str(b.filename, 100), url: null, demo: true });
      case 'save_client': {
        const name = str(b.name, 160); if (!name) return bad(400, 'Please add a name.');
        let c = b.id && d.clients.find(x => x.id === b.id), code;
        if (c) Object.assign(c, { name, note: str(b.note, 1000), active: b.active !== false });
        else { code = newCode(d); c = { id: uid(), name, code, note: str(b.note, 1000), active: b.active !== false, last_seen: null, created_at: iso() }; d.clients.push(c); }
        if (Array.isArray(b.program_ids)) { d.client_programs = d.client_programs.filter(l => l.client_id !== c.id); b.program_ids.forEach(pid => d.client_programs.push({ client_id: c.id, program_id: pid })); }
        save(d); return ok({ id: c.id, code });
      }
      case 'regen_code': { const c = d.clients.find(x => x.id === b.id); const code = newCode(d); if (c) c.code = code; save(d); return ok({ code }); }
      case 'delete_client': d.ws = (d.ws || []).filter(x => x.client_id !== b.id); d.progress = d.progress.filter(p => p.client_id !== b.id); d.client_programs = d.client_programs.filter(l => l.client_id !== b.id); d.clients = d.clients.filter(c => c.id !== b.id); save(d); return ok({});
    }
    return bad(400, 'Unknown action');
  }

  const quiz = b => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || '') && /^[abc]$/.test(b.result || '') ? ok({}) : bad(400, 'Please enter a valid email address.');
  const contact = b => (!String(b.name || '').trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || '') || String(b.message || '').trim().length < 3) ? bad(400, 'Please add your name, a valid email, and a short message.') : ok({});

  // ---------- intercept the site's own API calls ----------
  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts = {}) => {
    const u = String(url);
    const route = /\/api\/members$/.test(u) ? 'm' : /\/api\/stages-contact$/.test(u) ? 'c' : /\/api\/stages-quiz-result$/.test(u) ? 'q' : null;
    if (!route) return realFetch(url, opts);
    let b = {}; try { b = JSON.parse(opts.body || '{}'); } catch { /* empty */ }
    const token = ((opts.headers || {}).Authorization || '').replace(/^Bearer\s+/i, '');
    await new Promise(r => setTimeout(r, 350 + Math.random() * 250));
    const [status, body] = route === 'm' ? members(b, token) : route === 'c' ? contact(b) : quiz(b);
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };

  // ---------- small demo notice ----------
  document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style'); st.textContent = ".demo-pill{position:fixed;left:1rem;bottom:1rem;z-index:40;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 2rem);background:var(--ink);color:#F3EADB;font:500 .82rem/1.3 var(--sans);padding:.55rem .9rem;border-radius:999px;box-shadow:0 12px 30px -12px rgba(0,0,0,.5)}\n.demo-pill button{background:transparent;border:1px solid rgba(243,234,219,.5);color:#F3EADB;border-radius:999px;padding:.15rem .7rem;font:inherit;cursor:pointer}\n.demo-pill button:hover{background:#F3EADB;color:var(--ink)}\n@media (max-width:1060px){.demo-pill{bottom:4.5rem}}\n"; document.head.append(st);
    const el = document.createElement('div'); el.className = 'demo-pill';
    el.innerHTML = '<span>Demo: nothing is sent or saved on a server.</span> <button type="button">Reset demo data</button> <button type="button" aria-label="Hide this note">\u00d7</button>';
    const [reset, hide] = el.querySelectorAll('button');
    reset.addEventListener('click', () => { localStorage.removeItem(KEY); sessionStorage.clear(); localStorage.removeItem('tk_members_token'); location.reload(); });
    hide.addEventListener('click', () => el.remove());
    document.body.append(el);
  });
})();
