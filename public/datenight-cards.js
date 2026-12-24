/* The four decks of The Date Night Project. The card pictures live in assets/dn/<deck>/01.jpg, 02.jpg and so on.
   To add a card, put the next number in the folder and raise that deck's count here. */
(function () {
  var counts = { DATE: 67, CONVERSATION: 50, CREATIVITY: 106, BYTE: 66 };
  var out = {};
  Object.keys(counts).forEach(function (k) {
    out[k] = [];
    for (var i = 1; i <= counts[k]; i++) out[k].push('assets/dn/' + k.toLowerCase() + '/' + (i < 10 ? '0' + i : i) + '.jpg');
  });
  window.DN_CARDS = out;
}());
