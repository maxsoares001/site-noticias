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
 const lista=await (await fetch(base+'noticias.json')).json();
 const termo=new URLSearchParams(location.search).get('busca')?.toLowerCase();
 return lista.filter(n=>(!categoria||n.categoria===categoria)&&(!termo||(n.titulo+' '+n.resumo).toLowerCase().includes(termo)));
}
function cartao(n,base=''){return `<article class="card"><a href="${base}${n.url}"><img src="${n.imagem}" alt=""><div class="texto"><span class="etiqueta">${n.categoria}</span><h3>${n.titulo}</h3><p>${n.resumo}</p><span class="meta">${n.data}</span></div></a></article>`}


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
  const mostrarComentarios = cs => { if (lista) lista.innerHTML = cs.length ? cs.map(c => `<div class="comentario"><strong>${escapar(c.nome)}</strong> <small>${new Date(c.data).toLocaleString('pt-BR')}</small><p>${escapar(c.mensagem)}</p></div>`).join('') : '<p class="meta">Seja o primeiro a comentar.</p>'; };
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
    const atual = location.pathname.split('/').pop();
    const outras = lista.filter(n => !n.url.endsWith(atual)).slice(0, 3);
    caixa.innerHTML = outras.map(n => cartao(n, base)).join('');
  } catch (e) {}
});

// ===== Compartilhar e imprimir (entra sozinho em toda postagem) =====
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
    '<a class="btn-compartilhar whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=' + texto + '">WhatsApp</a>' +
    '<a class="btn-compartilhar facebook" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">Facebook</a>' +
    '<a class="btn-compartilhar x" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=' + encodeURIComponent(titulo) + '&url=' + encodeURIComponent(url) + '">X</a>' +
    '<button type="button" class="btn-compartilhar copiar">Copiar link</button>' +
    '<button type="button" class="btn-compartilhar imprimir">🖨️ Imprimir</button>';
  const meta = artigo.querySelector('.meta');
  if (meta) meta.after(barra); else artigo.querySelector('h1').after(barra);
  barra.querySelector('.copiar').onclick = async e => {
    try { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copiado! ✅'; }
    catch (err) { e.target.textContent = 'Copie da barra de endereço'; }
    setTimeout(() => e.target.textContent = 'Copiar link', 2500);
  };
  barra.querySelector('.imprimir').onclick = () => window.print();
});
