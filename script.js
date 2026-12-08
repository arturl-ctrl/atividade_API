const API_URL = "https://api.disneyapi.dev/character";

const inputNome = document.getElementById("nome");
const btnBuscar = document.getElementById("btnBuscar");
const btnLimpar = document.getElementById("btnLimpar");
const mensagem = document.getElementById("mensagem");
const imagem = document.getElementById("imagem");
const vazio = document.getElementById("vazio");
const nomeEncontrado = document.getElementById("nomeEncontrado");

// nomes em português que a API não conhece -> nome em inglês
const APELIDOS = {
  "detona ralph": "Wreck-It Ralph",
  "pato donald": "Donald Duck",
  "pateta": "Goofy",
  "ursinho pooh": "Winnie the Pooh",
  "branca de neve": "Snow White"
};

function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // tira acentos
    .replace(/[^a-z0-9 ]/g, " ")      // hífen e pontuação viram espaço
    .replace(/\s+/g, " ")
    .trim();
}

// quanto maior a pontuação, mais parecido com o que o usuário digitou
function pontuar(personagem, busca) {
  const nome = normalizar(personagem.name);
  const termo = normalizar(busca);
  let pontos = 0;

  if (nome === termo) pontos += 100;                              // nome exato
  else if (nome.startsWith(termo + " ")) pontos += 60;            // começa com o termo
  else if ((" " + nome + " ").includes(" " + termo + " ")) pontos += 40; // termo é uma palavra do nome

  // duplas e grupos ("Jack and Ralph") ficam atrás de personagens individuais
  if (/ and | e /.test(nome) && !/ and | e /.test(termo)) pontos -= 30;

  // personagens que aparecem em mais obras tendem a ser os mais conhecidos
  const aparicoes =
    (personagem.films || []).length +
    (personagem.shortFilms || []).length +
    (personagem.tvShows || []).length +
    (personagem.videoGames || []).length;
  pontos += Math.min(aparicoes, 10);

  return pontos;
}

function mostrarMensagem(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.classList.toggle("erro", erro);
}

function limparResultado() {
  imagem.hidden = true;
  imagem.removeAttribute("src");
  imagem.alt = "";
  vazio.hidden = false;
  nomeEncontrado.textContent = "";
}

async function buscarPersonagem() {
  const nome = inputNome.value.trim();

  if (nome === "") {
    limparResultado();
    mostrarMensagem("Digite o nome de um personagem.", true);
    return;
  }

  limparResultado();
  mostrarMensagem("Buscando...");

  try {
    const termo = APELIDOS[normalizar(nome)] || nome;

    // pageSize=50 traz mais resultados, para o personagem certo não ficar de fora
    const resposta = await fetch(`${API_URL}?name=${encodeURIComponent(termo)}&pageSize=50`);

    if (!resposta.ok) {
      throw new Error("Erro na API: " + resposta.status);
    }

    const json = await resposta.json();
    const lista = Array.isArray(json.data) ? json.data : [json.data];

    // fica só com quem tem imagem e escolhe o resultado mais parecido com o que foi digitado
    const comImagem = lista.filter((p) => p && p.imageUrl);
    comImagem.sort((a, b) => pontuar(b, termo) - pontuar(a, termo));
    const personagem = comImagem[0];

    if (!personagem) {
      mostrarMensagem("Nenhum personagem com imagem encontrado. Tente outro nome (em inglês).", true);
      return;
    }

    imagem.src = personagem.imageUrl;
    imagem.alt = "Imagem de " + personagem.name;
    imagem.hidden = false;
    vazio.hidden = true;
    nomeEncontrado.textContent = personagem.name;
    mostrarMensagem("");
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível buscar agora. Verifique sua conexão e tente de novo.", true);
  }
}

btnBuscar.addEventListener("click", buscarPersonagem);

inputNome.addEventListener("keydown", (e) => {
  if (e.key === "Enter") buscarPersonagem();
});

btnLimpar.addEventListener("click", () => {
  inputNome.value = "";
  limparResultado();
  mostrarMensagem("");
  inputNome.focus();
});