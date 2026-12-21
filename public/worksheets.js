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
  },
  'heart-path-2': {
    id: 'heart-path-2', eyebrow: 'The Heart Path · Part 2 of 4', title: 'Open or Closed?', sub: 'From awareness to allowance. Reflection and discovery.', pdf: '',
    sections: [
      { title: 'The distinction', intro: 'An open or closed heart is a felt experience, not a report card on your character. Pay attention to your body.', fields: [
        { id: 'open', kind: 'long', label: "When I am open and present, what changes in my body, breathing, attention, or tone?" },
        { id: 'closed', kind: 'long', label: "When I close down or defend, where do I feel it physically?" },
        { id: 'moment', kind: 'long', label: "One recent moment when I closed: what actually happened?" },
        { id: 'told', kind: 'long', label: "What did I tell myself? What did I do next?" } ] },
      { title: 'Notice. Allow. Feel. Choose.', intro: 'Notice the sensation. Allow it for a moment. Feel one breath. Then choose your response. Letting go is not pushing away. Bring one real, manageable situation into the work.', fields: [
        { id: 'notice', kind: 'long', label: "NOTICE: In that moment, what did I feel in my body?" },
        { id: 'allow', kind: 'long', label: "ALLOW: What happens if I stop trying to make the feeling disappear?" },
        { id: 'feel', kind: 'long', label: "FEEL: What changed, if anything, when I stayed with one easy breath?" },
        { id: 'choose', kind: 'long', label: "CHOOSE: What could I say or do without punishing, snapping, or withdrawing?" },
        { id: 'boundary', kind: 'long', label: "What boundary or clear request could I make while staying open?" } ] },
      { title: 'Seven-day practice', intro: 'For seven days, notice one moment of closing. Allow the feeling for one breath, then choose a response.', fields: [
        { id: 'week', kind: 'grid', label: 'Your seven days', rowLabel: 'Day', rows: ['1', '2', '3', '4', '5', '6', '7'], cols: ["When I closed","What I noticed / allowed","My response"] },
        { id: 'learn', kind: 'long', label: "What did I learn about opening and closing?" },
        { id: 'next', kind: 'long', label: "What resentment or grievance will I examine in Part Three, without forcing forgiveness?" } ] }
    ]
  },
  'heart-path-3': {
    id: 'heart-path-3', eyebrow: 'The Heart Path · Part 3 of 4', title: 'The Event, Story, and Grip', sub: 'From forgiveness as an act to a way of being. Reflection and discovery.', pdf: '',
    sections: [
      { title: 'The distinction', intro: 'Ordinary Forgiveness may involve apologies and repair. Quantum Forgiveness invites a different way of being; it does not excuse harm.', fields: [
        { id: 'choose', kind: 'long', label: "Choose one small or moderate disappointment I am willing to examine:" },
        { id: 'event', kind: 'long', label: "THE EVENT: What actually happened, without adding my conclusions?" },
        { id: 'story', kind: 'long', label: "THE STORY: What do I keep replaying or prosecuting?" },
        { id: 'grip', kind: 'long', label: "THE GRIP: What am I holding onto? What does holding on seem to give me?" } ] },
      { title: 'Release the inner prosecution', intro: 'Letting go of inner prosecution does not mean saying what happened was okay. Repair, boundaries, and safety still matter. Bring one real, manageable situation into the work.', fields: [
        { id: 'understand', kind: 'long', label: "What would I like this person to finally understand, admit, or validate?" },
        { id: 'costs', kind: 'long', label: "What does replaying this story cost me in attention, peace, or connection?" },
        { id: 'percent', kind: 'long', label: "What might ONE PERCENT less grip look like for me?" },
        { id: 'repair', kind: 'long', label: "What apology, repair, boundary, or practical action is still needed?" },
        { id: 'loosen1', kind: 'text', label: 'I can loosen my hold on…' }, { id: 'loosen2', kind: 'text', label: '…and still be clear about…' } ] },
      { title: 'Seven-day practice', intro: 'Choose one manageable resentment. Notice the story and experiment with loosening your grip.', fields: [
        { id: 'week', kind: 'grid', label: 'Your seven days', rowLabel: 'Day', rows: ['1', '2', '3', '4', '5', '6', '7'], cols: ["The story I noticed","One moment of less grip","Clear action, if any"] },
        { id: 'changed', kind: 'long', label: "What changed inside me, if anything?" },
        { id: 'picture', kind: 'long', label: "What picture do I keep insisting life must follow?", hint: "Bring this into Part Four." } ] }
    ]
  }
};
