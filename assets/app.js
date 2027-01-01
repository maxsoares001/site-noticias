const temaSalvo=localStorage.getItem('upandoinfo-tema');
if(temaSalvo)document.documentElement.dataset.theme=temaSalvo;
document.addEventListener('DOMContentLoaded',()=>{
 const botao=document.getElementById('botao-tema');
 const atualizar=()=>{if(botao)botao.textContent=document.documentElement.dataset.theme==='dark'?'☀️ Claro':'🌙 Escuro'};
 atualizar();
 if(botao)botao.onclick=()=>{const novo=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=novo;localStorage.setItem('upandoinfo-tema',novo);atualizar()};
 const data=document.getElementById('data-hoje');
 if(data)data.textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 document.querySelectorAll('.galeria img').forEach(img=>{const esconder=()=>img.remove();if((img.getAttribute('src')||'').includes('COLE_'))esconder();else img.addEventListener('error',esconder)});
 const busca=document.getElementById('form-busca');
 if(busca)busca.onsubmit=e=>{e.preventDefault();const q=document.getElementById('campo-busca').value.trim();if(q)location.href=(document.body.dataset.base||'')+'noticias.html?busca='+encodeURIComponent(q)};
});
async function carregarNoticias(categoria){
 const base=document.body.dataset.base||'';
 let lista=[];try{lista=await (await fetch(base+'noticias.json')).json()}catch(e){try{const txt=await (await fetch(base+'noticias.json')).text();lista=JSON.parse(txt.replace(/,\s*([\]}])/g,'$1'))}catch(e2){lista=[]}}
 const termo=new URLSearchParams(location.search).get('busca')?.toLowerCase();
 const agora=Date.now();return lista.filter(n=>(!n.publicarEm||new Date(n.publicarEm).getTime()<=agora)&&(!categoria||n.categoria===categoria||n.categoria2===categoria)&&(!termo||(n.titulo+' '+n.resumo+' '+((n.tags||[]).join(' '))).toLowerCase().includes(termo)));
}
function cartao(n,base=''){return `<article class="card"><a href="${base}${n.url}"><img src="${n.imagem}" alt=""><div class="texto"><span class="etiqueta">${n.categoria}</span>${n.categoria2&&n.categoria2!==n.categoria?' <span class="etiqueta">'+n.categoria2+'</span>':''}<h3>${n.titulo}</h3><p>${n.resumo}</p><span class="meta">${n.data}</span></div></a></article>`}


// ===== Comentários e reações =====
// Depois de criar o Worker na Cloudflare, cole o endereço dele aqui:
const API_COMENTARIOS = 'https://upandoinfo-comentarios.maxsoares001.workers.dev';
document.addEventListener('DOMContentLoaded', async () => {
  const botoes = document.querySelectorAll('.reacoes button');
  const lista = document.getElementById('lista-comentarios');
  if (!botoes.length && !lista) return;
  const pagina = location.pathname;
  const escapar = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rotulos = { gostei: '👍 Gostei', amei: '❤️ Amei', surpreso: '😮 Surpreso', triste: '😢 Triste', bravo: '😡 Bravo' };
  const mostrarReacoes = r => botoes.forEach(b => b.textContent = rotulos[b.dataset.reacao] + ' (' + (r[b.dataset.reacao] || 0) + ')');
  let comentariosAtuais = [];
  const emojisC = ['👍','❤️','😂','😮','😢'];
  const htmlComentario = (c, nivel) => {
    const filhos = comentariosAtuais.filter(x => x.pai && c.id && x.pai === c.id);
    const reacoes = emojisC.map(e => `<button type="button" class="emoji-btn" data-id="${c.id || ''}" data-emoji="${e}">${e}${c.reacoes && c.reacoes[e] ? ' ' + c.reacoes[e] : ''}</button>`).join('');
    return `<div class="comentario${nivel ? ' resposta' : ''}"><strong>${escapar(c.nome)}</strong> <small>${new Date(c.data).toLocaleString('pt-BR')}</small><p>${escapar(c.mensagem)}</p><div class="comentario-acoes">${reacoes}${c.id ? `<button type="button" class="responder-btn" data-id="${c.id}">Responder</button>` : ''}</div><div class="responder-area" id="resp-${c.id || ''}"></div>${filhos.map(f => htmlComentario(f, 1)).join('')}</div>`;
  };
  const mostrarComentarios = cs => {
    comentariosAtuais = cs || [];
    if (!lista) return;
    const raizes = comentariosAtuais.filter(c => !c.pai);
    lista.innerHTML = raizes.length ? raizes.map(c => htmlComentario(c, 0)).join('') : '<p class="meta">Seja o primeiro a comentar.</p>';
    lista.querySelectorAll('.emoji-btn').forEach(b => b.onclick = async () => {
      const chave = 'emoji-' + pagina + '-' + b.dataset.id;
      if (localStorage.getItem(chave)) return;
      localStorage.setItem(chave, b.dataset.emoji);
      try {
        const r = await (await fetch(API_COMENTARIOS + '/reagir-comentario?pagina=' + encodeURIComponent(pagina), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.dataset.id, emoji: b.dataset.emoji }) })).json();
        if (r.comentarios) mostrarComentarios(r.comentarios);
      } catch (e) { localStorage.removeItem(chave); }
    });
    lista.querySelectorAll('.responder-btn').forEach(b => b.onclick = () => {
      const area = document.getElementById('resp-' + b.dataset.id);
      if (!area || area.innerHTML) { if (area) area.innerHTML = ''; return; }
      area.innerHTML = `<form class="form-resposta"><input required maxlength="60" placeholder="Seu nome" class="resp-nome"><textarea required maxlength="1000" rows="2" placeholder="Escreva sua resposta..." class="resp-msg"></textarea><button>Enviar resposta</button></form>`;
      area.querySelector('form').onsubmit = async e => {
        e.preventDefault();
        const nome = area.querySelector('.resp-nome').value;
        const mensagem = area.querySelector('.resp-msg').value;
        try {
          const r = await (await fetch(API_COMENTARIOS + '/comentar?pagina=' + encodeURIComponent(pagina), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome, mensagem, pai: b.dataset.id }) })).json();
          if (r.comentarios) mostrarComentarios(r.comentarios);
        } catch (err) {}
      };
    });
  };
  if (API_COMENTARIOS.startsWith('COLE_')) { mostrarReacoes({}); if (lista) lista.innerHTML = '<p class="meta">Comentários serão ativados em breve.</p>'; const f0 = document.getElementById('form-comentario'); if (f0) f0.onsubmit = e => e.preventDefault(); return; }
  try {
    const dados = await (await fetch(API_COMENTARIOS + '/dados?pagina=' + encodeURIComponent(pagina))).json();
    mostrarReacoes(dados.reacoes || {}); mostrarComentarios(dados.comentarios || []);
  } catch (e) { mostrarReacoes({}); }
  const chaveReacao = 'reacao-' + pagina;
  const marcar = () => botoes.forEach(b => b.classList.toggle('escolhido', b.dataset.reacao === localStorage.getItem(chaveReacao)));
  marcar();
  botoes.forEach(b => b.onclick = async () => {
    if (localStorage.getItem(chaveReacao) || b.disabled) return;
    botoes.forEach(x => x.disabled = true);
    try {
      const resp = await fetch(API_COMENTARIOS + '/reagir?pagina=' + encodeURIComponent(pagina), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo: b.dataset.reacao }) });
      const r = await resp.json();
      if (!resp.ok) throw new Error(r.erro || 'falha');
      localStorage.setItem(chaveReacao, b.dataset.reacao); marcar();
      mostrarReacoes(r.reacoes || {});
    } catch (e) { /* não marca a reação: a pessoa pode tentar de novo */ }
    botoes.forEach(x => x.disabled = false);
  });
  const form = document.getElementById('form-comentario');
  if (form) form.onsubmit = async e => {
    e.preventDefault();
    const nome = document.getElementById('comentario-nome').value;
    const mensagem = document.getElementById('comentario-mensagem').value;
    const botaoEnviar = form.querySelector('button');
    if (botaoEnviar) { botaoEnviar.disabled = true; botaoEnviar.textContent = 'Enviando...'; }
    try {
      const resp = await fetch(API_COMENTARIOS + '/comentar?pagina=' + encodeURIComponent(pagina), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome, mensagem }) });
      const r = await resp.json();
      if (!resp.ok) throw new Error(r.erro || 'falha');
      mostrarComentarios(r.comentarios || []); form.reset();
    } catch (err) {
      if (lista) lista.insertAdjacentHTML('afterbegin', '<p class="meta">Não foi possível enviar agora. Tente de novo em instantes.</p>');
    }
    if (botaoEnviar) { botaoEnviar.disabled = false; botaoEnviar.textContent = 'Enviar comentário'; }
  };
});

document.addEventListener('DOMContentLoaded', async () => {
  const caixa = document.getElementById('relacionadas');
  if (!caixa) return;
  const base = document.body.dataset.base || '';
  try {
    const lista = await (await fetch(base + 'noticias.json')).json();
    const atual = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/\.html$/,'');
    const catsAtual = [...document.querySelectorAll('.artigo .etiqueta')].map(e => e.textContent.trim());
    const agora = Date.now();
    const semAtual = lista.filter(n => (!n.publicarEm || new Date(n.publicarEm).getTime() <= agora) && decodeURIComponent(String(n.url || '').split('/').pop()).replace(/\.html$/,'') !== atual);
    const mesmas = semAtual.filter(n => catsAtual.includes(n.categoria) || catsAtual.includes(n.categoria2));
    const resto = semAtual.filter(n => !mesmas.includes(n));
    const outras = [...mesmas, ...resto].slice(0, 3);
    caixa.innerHTML = outras.map(n => cartao(n, base)).join('');
  } catch (e) {}
});


// ===== Compartilhar e imprimir: só ícones em círculo, logos originais =====
document.addEventListener('DOMContentLoaded', () => {
  const artigo = document.querySelector('.artigo');
  if (!artigo || !artigo.querySelector('h1')) return;
  const titulo = artigo.querySelector('h1').textContent.trim();
  const url = location.href;
  const texto = encodeURIComponent(titulo + ' — ' + url);
  const barra = document.createElement('div');
  barra.className = 'barra-compartilhar';
  barra.innerHTML =
    '<strong>Compartilhar:</strong>' +
    '<a class="btn-compartilhar facebook" target="_blank" rel="noopener" title="Compartilhar no Facebook" aria-label="Compartilhar no Facebook" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg></a>' +
    '<a class="btn-compartilhar whatsapp" target="_blank" rel="noopener" title="Compartilhar no WhatsApp" aria-label="Compartilhar no WhatsApp" href="https://wa.me/?text=' + texto + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg></a>' +
    '<a class="btn-compartilhar x" target="_blank" rel="noopener" title="Compartilhar no X" aria-label="Compartilhar no X" href="https://twitter.com/intent/tweet?text=' + encodeURIComponent(titulo) + '&url=' + encodeURIComponent(url) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/></svg></a>' +
    '<button type="button" class="btn-compartilhar imprimir" title="Imprimir" aria-label="Imprimir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/></svg></button>';
  const meta = artigo.querySelector('.meta');
  if (meta) meta.after(barra); else artigo.querySelector('h1').after(barra);
  barra.querySelector('.imprimir').onclick = () => window.print();
});

// ===== Acessibilidade: VLibras (Libras, gratuito do governo) =====
document.addEventListener('DOMContentLoaded', () => {
  const s = document.createElement('script');
  s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
  s.onload = () => { try { new window.VLibras.Widget({ rootPath: 'https://vlibras.gov.br/app', avatar: 'icaro', position: 'R' }); } catch (e) {} };
  document.body.appendChild(s);
});

// ===== Ouvir a notícia: narração com a voz do navegador =====
document.addEventListener('DOMContentLoaded', () => {
  const artigo = document.querySelector('.artigo');
  if (!artigo || !artigo.querySelector('h1') || !('speechSynthesis' in window) || artigo.querySelector('audio')) return;
  const barra = document.createElement('div');
  barra.className = 'player-audio';
  barra.innerHTML = '<button type="button" class="audio-play">▶ Ouvir a notícia</button>' +
    '<button type="button" class="audio-parar" hidden>⏹ Parar</button>' +
    '<label>Voz: <select class="audio-voz"><option value="feminina">Feminina</option><option value="masculina">Masculina</option></select></label>';
  const compartilhar = artigo.querySelector('.barra-compartilhar');
  if (compartilhar) compartilhar.after(barra);
  else { const meta = artigo.querySelector('.meta'); if (meta) meta.after(barra); else artigo.querySelector('h1').after(barra); }
  const btnPlay = barra.querySelector('.audio-play');
  const btnParar = barra.querySelector('.audio-parar');
  const selVoz = barra.querySelector('.audio-voz');
  selVoz.value = localStorage.getItem('upandoinfo-voz') || 'feminina';
  const nomesFem = ['maria', 'francisca', 'luciana', 'camila', 'fernanda', 'vitoria', 'vitória', 'google português', 'female', 'feminina'];
  const nomesMasc = ['daniel', 'antonio', 'antônio', 'felipe', 'ricardo', 'jorge', 'male', 'masculina'];
  const escolherVoz = () => {
    const vozes = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('pt'));
    if (!vozes.length) return null;
    const nomes = selVoz.value === 'masculina' ? nomesMasc : nomesFem;
    return vozes.find(v => nomes.some(n => v.name.toLowerCase().includes(n))) || vozes[0];
  };
  const textos = () => {
    const partes = [artigo.querySelector('h1').textContent.trim()];
    artigo.querySelectorAll(':scope > p').forEach(p => { if (!p.classList.contains('meta')) partes.push(p.textContent.trim()); });
    return partes.filter(Boolean).join('. ').match(/[^.!?]+[.!?]+|\S[^.!?]*$/g) || [];
  };
  let tocando = false;
  const parar = () => { speechSynthesis.cancel(); tocando = false; btnPlay.textContent = '▶ Ouvir a notícia'; btnParar.hidden = true; };
  btnParar.onclick = parar;
  selVoz.onchange = () => { localStorage.setItem('upandoinfo-voz', selVoz.value); if (tocando) parar(); };
  btnPlay.onclick = () => {
    if (tocando && speechSynthesis.speaking && !speechSynthesis.paused) { speechSynthesis.pause(); btnPlay.textContent = '▶ Continuar'; return; }
    if (tocando && speechSynthesis.paused) { speechSynthesis.resume(); btnPlay.textContent = '⏸ Pausar'; return; }
    parar();
    const voz = escolherVoz();
    const frases = textos();
    frases.forEach((frase, i) => {
      const u = new SpeechSynthesisUtterance(frase.trim());
      u.lang = 'pt-BR'; u.rate = 1;
      if (voz) u.voice = voz;
      if (i === frases.length - 1) u.onend = parar;
      speechSynthesis.speak(u);
    });
    tocando = true;
    btnPlay.textContent = '⏸ Pausar';
    btnParar.hidden = false;
  };
  window.addEventListener('beforeunload', () => speechSynthesis.cancel());
});

// Newsletter: garante aba no menu e caixinha em páginas antigas
document.addEventListener('DOMContentLoaded', () => {
  const menu = document.querySelector('.menu');
  if (menu && !menu.querySelector('.menu-newsletter')) {
    const a = document.createElement('a');
    a.className = 'menu-newsletter'; a.href = '#newsletter'; a.textContent = '📬 Newsletter';
    menu.appendChild(a);
  }
  if (!document.getElementById('newsletter')) {
    const sec = document.createElement('section');
    sec.className = 'newsletter-box'; sec.id = 'newsletter';
    sec.innerHTML = '<iframe width="540" height="560" src="https://a6c6c993.sibforms.com/v2/serve/MUIFAM2_YP6w8yp9ekw6Pu9JBJ4q8aXjMz56smJOfiqPvuV9dHXkkJ4frcgVbnt1JQ22O3GIhgIiKjDJDcT7baE1q_UMfL4K6tCsa8afiS_m1lnpEdhBNK5kYonuKXxV6Z2dPBuPy75StieyOgli_lNTtk-clOmxbeyMjPoCa2pLYzWF-GU7pS1IO-z97I21z2hjCH-MDP1Rx6a3VQ==" frameborder="0" scrolling="no" allowfullscreen style="display:block;margin:0 auto;max-width:100%;border-radius:12px"></iframe>';
    const rodape = document.querySelector('.rodape');
    if (rodape) rodape.parentNode.insertBefore(sec, rodape);
  }
});
