(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const log = event => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event, pagina: location.pathname});
    window.clarity?.('event', event);
  };
  document.querySelectorAll('[data-diagnostic]').forEach(link => {
    const url = new URL(link.href);
    url.searchParams.set('origem', link.dataset.placement || 'site');
    link.href = url.href;
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.hostname === 'wa.me') log('whatsapp_clique');
    if (link.pathname === '/diagnostico/' && location.pathname !== link.pathname) log('diagnostico_clique');
    if (link.protocol === 'mailto:') log('email_clique');
  });

  if (el('simulador')) {
    const brl = new Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'});
    function calculate() {
      const value = el('gasto').value.trim().replace(/^R\$\s*/, '');
      const valid = /^(?:\d{1,10}|\d{1,3}(?:\.\d{3}){1,2})(?:,\d{1,2})?$/.test(value);
      const amount = Number(value.replaceAll('.', '').replace(',', '.'));
      const ok = valid && amount > 0;
      el('erro').textContent = ok ? '' : 'Informe um valor positivo em reais, como 1.250,50.';
      el('gasto').setAttribute('aria-invalid', String(!ok));
      const cents = Math.round(Math.round(amount * 100) * parseInt(el('taxa').value, 10) / 100);
      el('mes').textContent = ok ? brl.format(cents/100) : '—';
      el('ano').textContent = ok ? brl.format(cents*12/100) : '—';
      return ok;
    }
    el('simulador').addEventListener('input', calculate);
    el('simulador').addEventListener('submit', e => {
      e.preventDefault();
      if (calculate()) log('simulacao_concluida');
      else el('gasto').focus();
    });
    calculate();
  }
  if (!el('checklist')) return;
  const referral = new URL(el('parceiros').href);
  for (const [key,value] of new URLSearchParams(location.search)) {
    if (/^(utm_(source|medium|campaign|content)|ref|parceiro|partner)$/.test(key)) referral.searchParams.set(key,value);
  }
  el('parceiros').href=referral.href;
  const form = el('checklist'), sector = el('setor'), report = el('relatorio');
  const dimensions = ['Processos','Sistemas','Dados','Pessoas','Governança'];
  // Duas perguntas por dimensão. Recomendações correspondem à pergunta de menor pontuação.
  const segments = {
    logistica: [
      ['A equipe testa o fluxo de um novo cliente antes da primeira carga?', 'Simule um pedido completo antes do início.'],
      ['A expedição confere volumes e documentos antes da saída?', 'Defina uma conferência de volumes por pedido.'],
      ['O WMS troca dados com o ERP sem redigitação?', 'Rastreie um pedido entre o WMS e o ERP.'],
      ['Os coletores mantêm conexão em todas as docas e corredores?', 'Teste a cobertura com um coletor durante o turno.'],
      ['O saldo do WMS confere com o estoque físico?', 'Conte uma amostra e investigue as divergências.'],
      ['A liderança acompanha o prazo de expedição por cliente?', 'Compare saídas reais com o prazo contratado.']
    ],
    construcao: [
      ['As medições seguem um fluxo de aprovação definido?', 'Defina quem confere e aprova cada medição.'],
      ['As compras são conferidas com o orçamento da obra?', 'Associe cada pedido à etapa orçada.'],
      ['O registro de campo chega ao ERP sem redigitação?', 'Acompanhe uma medição do campo ao ERP.'],
      ['Planejamento e suprimentos usam o mesmo cadastro de etapas?', 'Padronize os códigos das etapas da obra.'],
      ['O orçamento considera custos já contratados?', 'Compare o orçamento aos contratos vigentes.'],
      ['A equipe identifica desvios de prazo por obra?', 'Revise o avanço físico com os responsáveis.']
    ],
    outro: [
      ['As atividades críticas têm regras documentadas?', 'Documente o processo de maior volume.'],
      ['As exceções seguem uma rotina de aprovação?', 'Registre responsáveis por exceção.'],
      ['Os sistemas trocam dados sem redigitação?', 'Identifique um cadastro duplicado.'],
      ['A equipe consegue trabalhar sem planilhas paralelas?', 'Investigue por que o sistema não atende uma tarefa.'],
      ['Os números dos relatórios conferem com a operação?', 'Valide uma amostra de lançamentos.'],
      ['Cada indicador tem uma regra de cálculo definida?', 'Registre a fonte e a fórmula de cada indicador.']
    ]
  };
  const common = [
    ['Novos usuários praticam a rotina antes de operar sozinhos?', 'Crie um teste prático de treinamento.'],
    ['Há substitutos treinados para funções críticas?', 'Treine um segundo responsável para a atividade.'],
    ['A empresa confere as licenças em uso antes de renovar?', 'Compare a fatura com os usuários ativos.'],
    ['A equipe já testou como retomar o trabalho após uma falha?', 'Simule uma interrupção com a equipe responsável.']
  ];
  const initial = new URLSearchParams(location.search).get('segmento');
  if (Object.hasOwn(segments, initial)) sector.value = initial;
  let questions;
  function render() {
    questions = [...segments[sector.value], ...common];
    el('perguntas').innerHTML = questions.map(([q], i) =>
      '<fieldset><legend>' + (i+1) + '. ' + q + '</legend>' +
      ['Não','Em parte','Sim'].map((label,v) => '<label><input required type="radio" name="q'+i+'" value="'+v+'">'+label+'</label>').join('') +
      '</fieldset>').join('');
    el('ver').hidden = false;
  }
  sector.addEventListener('change', render);
  render();
  form.addEventListener('change', () => log('diagnostico_iniciado'), {once:true});
  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(form);
    const scores = questions.map((_,i) => Number(data.get('q'+i)));
    const total = scores.reduce((a,b) => a+b,0);
    const priorities = scores.map((v,i) => ({v,i})).filter(p => p.v < 2).sort((a,b)=>a.v-b.v).slice(0,3);
    report.innerHTML = '<h2>Seu resultado indicativo: '+total+' de 20 pontos</h2><ul>'+
      dimensions.map((d,i)=>'<li>'+d+': '+(scores[i*2]+scores[i*2+1])+' de 4</li>').join('')+'</ul>'+
      (priorities.length ? '<h3>Prioridades para revisão</h3><ol>'+priorities.map(({i})=>'<li>'+questions[i][1]+'</li>').join('')+'</ol>' :
      '<p>Você indicou que todas as práticas estão em uso. Verifique a execução com uma amostra de casos reais.</p>')+
      '<p>O resultado reflete suas respostas e não substitui uma auditoria. Se quiser discutir as prioridades, solicite uma conversa de 30 minutos.</p>'+
      '<a class="button button-primary" id="agendar">Pedir uma conversa no WhatsApp</a><button type="button" id="rever">Rever respostas</button>';
    const share = document.createElement('input');
    share.type = 'checkbox';
    const label = document.createElement('label');
    label.append(share, ' Incluir pontuação e prioridades na mensagem de WhatsApp');
    el('agendar').before(label);
    const contact = 'https://wa.me/5516991940396?text='+encodeURIComponent('Olá, Gustavo! Fiz a avaliação de '+sector.selectedOptions[0].text+' e gostaria de agendar uma conversa de 30 minutos.');
    function updateLink() {
      const summary = ' Minha pontuação foi '+total+'/20. '+priorities.map(({i}) => questions[i][1]).join(' ');
      el('agendar').href = contact + (share.checked ? encodeURIComponent(summary) : '');
    }
    share.onchange = updateLink;
    updateLink();
    el('rever').onclick=()=>{report.hidden=true;form.hidden=false;sector.focus();};
    form.hidden=true;report.hidden=false;report.focus();report.scrollIntoView();
    log('diagnostico_concluido');
  });
})();
