/* One question record for the current practice run and the first graded answer.
   Older backups may contain a bare answer array or an {answers, graded} pair. */
(() => {
  'use strict';
  const n = document.currentScript.dataset.module;
  const key = 'electronic_circuits.module' + n + '.knowledgeCheck.v1';
  function initialize() {
    const cards = [...document.querySelectorAll('.quiz-q,.quiz-item,.quizq')];
    if (!cards.length) return;
    const items = cards.map((card, index) => {
      const options = [...card.querySelectorAll('button.choice,input[type=radio]')];
      const answer = card.dataset.answer != null ? Number(card.dataset.answer)
        : options.findIndex(e=>e.value===card.dataset.correct);
      if (!options[answer]) throw new Error('Missing quiz key for question ' + (index+1));
      const feedback = card.querySelector('.feedback,.quiz-feedback');
      feedback.setAttribute('role','status');
      return {card, options, answer, feedback, id:'q_'+index};
    });
    const grade = document.getElementById('gradeQuiz');
    const indicator = document.getElementById('quizProgress') || document.createElement('small');
    if (!indicator.isConnected) document.querySelector('.progress-wrap,.progressbox')?.append(indicator);
    indicator.setAttribute('aria-live','polite');
    const score = document.querySelector('#quizScore,#m7x-quiz-score') || document.createElement('p');
    if (!score.isConnected) cards[0].before(score);
    score.setAttribute('role','status');
    let reset = document.querySelector('#resetQuiz,#quizReset,[data-quiz-reset]');
    if (!reset) {
      reset = document.createElement('button');
      reset.type='button'; reset.className='btn secondary'; reset.dataset.quizReset='';
      (grade || cards.at(-1)).after(reset);
    }
    reset.textContent='Retry for practice';
    const note=document.createElement('p');
    note.className='ece-quiz-policy';
    note.textContent=(grade?'Choose your answers, then select Grade quiz. Only submitted choices count. ':'Each question’s first choice counts. ')+'Practice retries keep your first-attempt grade. Tutor help never counts as an answer.';
    cards[0].before(note);
    const clean = values => items.map(({options},i) =>
      Number.isInteger(values?.[i]) && options[values[i]] ? values[i] : null);
    let answers=clean(), graded=false, first={};
    const snapshot=()=>({answers:answers.slice(),graded,first:{...first}});
    function mark(i) {
      const {id,answer,card}=items[i];
      if (first[id] || answers[i]===null) return;
      first[id]={id, index:answers[i],label:card.querySelector('h4,h3,p')?.textContent.trim().slice(0,90)||'Question '+(i+1),
        answered:true,firstCorrect:answers[i]===answer};
    }
    function render() {
      let count=0,correct=0;
      items.forEach(({card,options,answer,feedback},i)=>{
        const selected=answers[i], done=selected!==null;
        const show=done && (!grade||graded), ok=selected===answer;
        if (done) count++;
        if (show && ok) correct++;
        options.forEach((el,j)=>{
          if (grade) { el.checked=selected===j; return; }
          el.disabled=done;
          el.classList.toggle('correct',show && answer===j);
          el.classList.toggle('wrong',show && !ok && selected===j);
          el.setAttribute('aria-pressed',String(selected===j));
        });
        if (show) card.dataset.done='1'; else delete card.dataset.done;
        feedback.classList.toggle('incorrect',show&&!ok);
        feedback.classList.toggle('bad',show&&!ok);
        feedback.classList.toggle('ok',show&&ok);
        const hint=card.dataset.explanation || (ok?'':card.querySelector('.explain')?'See the explanation below.':'Review the highlighted answer and try the related example.');
        feedback.textContent=show?(ok?'Correct. ':'Review. ')+hint:grade && graded?'Select an answer.':'';
      });
      score.textContent=(grade && !graded?'':correct+' / '+items.length+' correct · ')+count+' answered';
      indicator.textContent='Knowledge check: '+count+' of '+items.length+' answered';
      try {localStorage.setItem(key,JSON.stringify(snapshot()));} catch {}
      document.dispatchEvent(new CustomEvent('electronic_circuits:quiz-updated'));
    }
    function restore(data, legacy={}, importing=false) {
      answers=clean(Array.isArray(data)?data:data?.answers);
      graded=!!(grade && data?.graded);
      const previous=first;
      first={};
      items.forEach(({id,options,answer},i)=>{
        // A retry or importing an earlier save cannot replace a recorded first try.
        if (importing && previous[id]) { first[id]=previous[id]; return; }
        const entry=data?.first?.[id];
        if (entry && Number.isInteger(entry.index) && options[entry.index]) {
          first[id]={id,index:entry.index,label:'Question '+(i+1),answered:true,firstCorrect:entry.index===answer};
        } else if (entry && typeof entry.firstCorrect==='boolean') {
          first[id]={id,label:'Question '+(i+1),answered:true,firstCorrect:entry.firstCorrect};
        } else if (answers[i]!==null && (!grade||graded)) {
          mark(i);
        } else if (!data?.first && legacy?.[id]?.answered && typeof legacy[id].firstCorrect==='boolean') {
          first[id]={id,label:'Question '+(i+1),answered:true,firstCorrect:legacy[id].firstCorrect};
        }
      });
      render();
    }
    items.forEach(({options},i)=>options.forEach((button,j)=>{
      button.addEventListener(grade?'change':'click',()=>{
        if (grade && !button.checked || !grade && answers[i]!==null) return;
        answers[i]=j; graded=false;
        if (!grade) mark(i);
        render();
      });
    }));
    if (grade) grade.addEventListener('click',()=>{graded=true;items.forEach((_,i)=>mark(i));render();});
    reset.addEventListener('click',()=>{answers=clean();graded=false;render();});
    window.ElectronicCircuitsQuiz={total:items.length,snapshot,restore};
    let saved,legacy;
    try { saved=JSON.parse(localStorage.getItem(key)); legacy=JSON.parse(localStorage.getItem('electronic_circuits_eval_mod_v2_module'+n))?.quizFirstAttempts; } catch {}
    restore(saved,legacy);
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',initialize,{once:true});
  else initialize();
})();
