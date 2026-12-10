/* ============================================================
   애착유형검사.com — 콘텐츠 페이지 참여형 위젯
   1) 자가체크(.selfcheck): 라디오 문항 점수를 더해 data-min~data-max에
      맞는 .selfcheck-band를 보여준다.
   2) 상황 퀴즈(.guess-card): 보기를 고르면 data-best 보기와 해설을 공개.
   문항·결과 문구는 HTML에 있고, 이 파일은 동작만 담당한다.
   GA 이벤트: selfcheck_start / selfcheck_complete / selfcheck_retry,
              scenario_quiz_answer / scenario_quiz_complete
   ============================================================ */
(function () {
  function t(name, params) { if (window.track) window.track(name, params || {}); }

  function initSelfcheck(box) {
    var id = box.getAttribute('data-check') || 'selfcheck';
    var items = box.querySelectorAll('.selfcheck-item');
    var total = items.length;
    var progress = box.querySelector('.selfcheck-progress');
    var result = box.querySelector('.selfcheck-result');
    var started = false, completedOnce = false;

    function update() {
      var answered = 0, score = 0;
      items.forEach(function (it) {
        var c = it.querySelector('input:checked');
        if (c) { answered++; score += +c.value; }
      });
      if (progress) progress.textContent = answered + ' / ' + total;
      if (answered < total) { result.hidden = true; return; }
      var bandName = '';
      result.querySelectorAll('.selfcheck-band').forEach(function (b) {
        var on = score >= +b.getAttribute('data-min') && score <= +b.getAttribute('data-max');
        b.classList.toggle('on', on);
        if (on) bandName = b.getAttribute('data-band');
      });
      result.querySelectorAll('.selfcheck-score-num').forEach(function (n) { n.textContent = score; });
      var wasHidden = result.hidden;
      result.hidden = false;
      if (wasHidden) {
        t('selfcheck_complete', { check_id: id, score: score, band: bandName, is_retry: completedOnce ? 'yes' : 'no' });
        completedOnce = true;
        result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    box.addEventListener('change', function () {
      if (!started) { started = true; t('selfcheck_start', { check_id: id }); }
      update();
    });
    var retry = box.querySelector('.selfcheck-retry');
    if (retry) retry.addEventListener('click', function () {
      box.querySelectorAll('input:checked').forEach(function (i) { i.checked = false; });
      t('selfcheck_retry', { check_id: id });
      update();
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    update();
  }

  function initGuessGroup(cards) {
    var answered = 0, best = 0;
    cards.forEach(function (card) {
      var qid = card.getAttribute('data-quiz') || '';
      var opts = card.querySelectorAll('.guess-opt');
      var explain = card.querySelector('.guess-explain');
      opts.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var isBest = btn.hasAttribute('data-best');
          opts.forEach(function (o) {
            o.disabled = true;
            if (o.hasAttribute('data-best')) o.classList.add('is-best');
          });
          btn.classList.add('is-picked');
          if (explain) explain.hidden = false;
          answered++; if (isBest) best++;
          t('scenario_quiz_answer', { quiz_id: qid, picked_best: isBest ? 'yes' : 'no' });
          if (answered === cards.length) {
            var sum = document.querySelector('.guess-summary');
            if (sum) {
              var label = sum.getAttribute('data-label') || '{total}개 중 {n}개를 골랐어요.';
              sum.textContent = label.replace('{total}', cards.length).replace('{n}', best);
              sum.hidden = false;
            }
            t('scenario_quiz_complete', { matched: best, total: cards.length });
          }
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.selfcheck').forEach(initSelfcheck);
    var cards = Array.prototype.slice.call(document.querySelectorAll('.guess-card'));
    if (cards.length) initGuessGroup(cards);
  });
})();
