/* Online worksheets, defined as data. Add a worksheet by adding an entry here.
   Field ids are what gets saved: reword labels freely, but never change an id once clients have answered.
   Kinds: text (one line), long (paragraph), grid (rows x columns of short answers), info (words only). */
window.TK_WORKSHEETS = {
  'heart-path-1': {
    id: 'heart-path-1',
    eyebrow: 'The Heart Path · Part 1 of 4',
    title: 'The Small Self',
    sub: 'From identity to awareness. Reflection and discovery.',
    pdf: '',
    sections: [
      { title: 'The distinction',
        intro: 'The Small Self is the familiar protective identity. Observe it; do not make it another reason to judge yourself.',
        fields: [
          { id: 'roles', kind: 'long', label: 'What three words or roles do I most often use to define myself?' },
          { id: 'moment', kind: 'long', label: 'Recall a recent moment when I felt criticized, rejected, dismissed, or controlled. What happened?' },
          { id: 'protecting', kind: 'long', label: 'What was I protecting?', hint: 'Approval, control, belonging, freedom, being right, something else?' },
          { id: 'cost', kind: 'long', label: 'What did my protective response cost me or the connection?' }
        ] },
      { title: 'Counterfeit love',
        intro: 'The Small Self can turn love into a bargain: “Give me enough proof and I will feel whole.” Notice the bargain without denying healthy needs. Bring one real, manageable situation into the work.',
        fields: [
          { id: 'admired', kind: 'long', label: 'What did I once admire in someone that I now wish were different?' },
          { id: 'proof', kind: 'long', label: 'What proof do I repeatedly ask someone to give me?', hint: 'That I matter, am safe, am loved, am right…' },
          { id: 'ifonly1', kind: 'text', label: 'Complete this: “If they would only…”' },
          { id: 'ifonly2', kind: 'text', label: '“…then I could finally feel…”' },
          { id: 'chase', kind: 'long', label: 'When I chase that proof, what happens to our connection?' },
          { id: 'possible', kind: 'long', label: 'What becomes possible if I stop making them responsible for my inner worth?' }
        ] },
      { title: 'Seven-day practice',
        intro: 'For seven days, catch one moment of protecting your identity. A few honest words each day are enough.',
        fields: [
          { id: 'week', kind: 'grid', label: 'Your seven days', rowLabel: 'Day', rows: ['1', '2', '3', '4', '5', '6', '7'], cols: ['What happened?', 'What was I protecting?', 'One new choice'] },
          { id: 'pattern', kind: 'long', label: 'What pattern did I discover most often?' },
          { id: 'explore', kind: 'long', label: 'What would I like to explore in Part Two: The Open Heart & Letting Go?' }
        ] }
    ]
  }
};
