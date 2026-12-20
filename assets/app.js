const temaSalvo=localStorage.getItem('upandoinfo-tema');
if(temaSalvo)document.documentElement.dataset.theme=temaSalvo;
document.addEventListener('DOMContentLoaded',()=>{
 const botao=document.getElementById('botao-tema');
 const atualizar=()=>{if(botao)botao.textContent=document.documentElement.dataset.theme==='dark'?'☀️ Claro':'🌙 Escuro'};
 atualizar();
 if(botao)botao.onclick=()=>{const novo=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=novo;localStorage.setItem('upandoinfo-tema',novo);atualizar()};
 const data=document.getElementById('data-hoje');
 if(data)data.textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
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

document.addEventListener('DOMContentLoaded',()=>{
 const chave='reacao-'+location.pathname;const salva=localStorage.getItem(chave);
 document.querySelectorAll('.reacoes button').forEach(b=>{
  if(b.dataset.reacao===salva)b.classList.add('escolhido');
  b.onclick=()=>{document.querySelectorAll('.reacoes button').forEach(x=>x.classList.remove('escolhido'));b.classList.add('escolhido');localStorage.setItem(chave,b.dataset.reacao)};
 });
});
