// kiosco: muestra las entregas a pantalla completa en una tablet.
// los trabajos se leen desde ../index.html, así hay una sola lista que mantener.

const ESPERA_GALERIA = 90; // segundos sin tocar la galería antes de volver al inicio
const ESPERA_SITIO = 180; // segundos con un sitio abierto antes de preguntar si sigue alguien
const CUENTA_REGRESIVA = 15; // segundos para responder "¿sigues ahí?"

const grilla = document.getElementById("grilla");
const aviso = document.querySelector(".aviso");
const pestanas = document.querySelectorAll(".pestanas button");
const visor = document.getElementById("visor");
const marco = document.getElementById("marco");
const visorTitulo = document.getElementById("visor-titulo");
const pregunta = document.getElementById("pregunta");
const cuenta = document.getElementById("cuenta");

let listas = { examen: [], solemne: [] };
let listaActual = "examen";

// leer los trabajos de la web principal

async function cargar() {
	aviso.hidden = true;
	try {
		const respuesta = await fetch("../index.html", { cache: "no-cache" });
		if (!respuesta.ok) throw new Error(respuesta.status);
		const doc = new DOMParser().parseFromString(await respuesta.text(), "text/html");
		const base = new URL("../", location.href);

		listas.examen = [...doc.querySelectorAll(".sitios a")].map((a) => ({
			url: new URL(a.getAttribute("href"), base).href,
			imagen: new URL(a.querySelector("img").getAttribute("src"), base).href,
			titulo: a.querySelector(".nombre").textContent.trim(),
			detalle: a.querySelector(".proyecto").textContent.trim(),
		}));

		listas.solemne = [...doc.querySelectorAll(".corrido a")].map((a) => ({
			url: new URL(a.getAttribute("href"), base).href,
			imagen: new URL(a.querySelector("img").getAttribute("src"), base).href,
			titulo: a.firstChild.textContent.trim(),
			detalle: a.querySelector(".grupo").textContent.trim(),
		}));

		if (!listas.examen.length) throw new Error("lista vacía");
		mostrar(listaActual);
	} catch (error) {
		console.error(error);
		aviso.hidden = false;
	}
}

aviso.addEventListener("click", cargar);

function mostrar(nombre) {
	listaActual = nombre;
	pestanas.forEach((b) => b.setAttribute("aria-pressed", b.dataset.lista === nombre));
	grilla.replaceChildren(
		...listas[nombre].map((trabajo) => {
			const li = document.createElement("li");
			const boton = document.createElement("button");
			boton.type = "button";
			boton.innerHTML = `<img alt="" width="900" height="563" loading="lazy"><span></span> <span class="secundario"></span>`;
			boton.querySelector("img").src = trabajo.imagen;
			boton.querySelector("span").textContent = trabajo.titulo;
			boton.querySelector(".secundario").textContent = trabajo.detalle;
			boton.addEventListener("click", () => abrir(trabajo));
			li.append(boton);
			return li;
		})
	);
	window.scrollTo(0, 0);
}

pestanas.forEach((b) => b.addEventListener("click", () => mostrar(b.dataset.lista)));

// abrir un sitio dentro del kiosco, con botón para volver

function abrir(trabajo) {
	marco.src = trabajo.url;
	visorTitulo.textContent = `${trabajo.titulo} // ${trabajo.detalle}`;
	visor.hidden = false;
	reiniciarEspera();
}

function cerrar() {
	visor.hidden = true;
	marco.src = "about:blank";
	reiniciarEspera();
}

document.getElementById("volver").addEventListener("click", cerrar);

// volver solo al inicio cuando nadie la usa

let espera = null;
let intervalo = null;

function reiniciarEspera() {
	clearTimeout(espera);
	const segundos = visor.hidden ? ESPERA_GALERIA : ESPERA_SITIO;
	espera = setTimeout(preguntar, segundos * 1000);
}

// los toques dentro del sitio abierto no llegan a esta página (es otro dominio),
// por eso con un sitio abierto se pregunta antes de cerrarlo
function preguntar() {
	const enInicio = visor.hidden && listaActual === "examen" && window.scrollY < 10;
	if (enInicio) return reiniciarEspera();
	if (visor.hidden) return alInicio();

	let quedan = CUENTA_REGRESIVA;
	cuenta.textContent = quedan;
	pregunta.hidden = false;
	intervalo = setInterval(() => {
		quedan -= 1;
		cuenta.textContent = quedan;
		if (quedan <= 0) alInicio();
	}, 1000);
}

function alInicio() {
	clearInterval(intervalo);
	pregunta.hidden = true;
	cerrar();
	mostrar("examen");
}

document.getElementById("sigo").addEventListener("click", () => {
	clearInterval(intervalo);
	pregunta.hidden = true;
	reiniciarEspera();
});

["pointerdown", "scroll", "keydown"].forEach((evento) =>
	window.addEventListener(evento, () => pregunta.hidden && reiniciarEspera(), { passive: true })
);

// en tablet: pantalla completa con el primer toque (si el navegador lo permite)
// y sin menú al mantener presionado

document.addEventListener(
	"pointerdown",
	() => {
		const raiz = document.documentElement;
		const pedir = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
		const yaEsApp = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
		if (pedir && !yaEsApp && !document.fullscreenElement) pedir.call(raiz)?.catch?.(() => {});
	},
	{ once: true }
);

document.addEventListener("contextmenu", (e) => e.preventDefault());

cargar();
reiniciarEspera();
