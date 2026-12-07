(function () {
  "use strict";
  var palco = document.getElementById("palco");
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var barra = document.getElementById("progresso");
  var contador = document.getElementById("contador");
  var total = slides.length;
  var atual = 0;
  var soPainel = /[?&]painel=1\b/.test(location.search || "");
  if (soPainel) {
    document.documentElement.classList.add("so-painel");
    Array.prototype.forEach.call(document.querySelectorAll("video"), function (v) { v.parentNode.removeChild(v); });
  }

  function dois(n) { return (n < 10 ? "0" : "") + n; }

  function escalar() {
    var e = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    palco.style.setProperty("--escala", e);
  }

  document.documentElement.classList.add("passos-js");
  function passosDe(s) { return semMovimento ? 0 : parseInt(s.getAttribute("data-passos") || "0", 10) || 0; }
  function passoDe(s) { return Math.min(passosDe(s), Math.max(0, parseInt(s.getAttribute("data-passo") || "0", 10) || 0)); }
  var indPassos = document.createElement("div");
  indPassos.id = "passos-ind"; indPassos.setAttribute("aria-hidden", "true");
  palco.appendChild(indPassos);
  var ultimoPassoEm = 0;
  function definirPasso(s, p, animar) {
    var n = passosDe(s);
    p = Math.min(n, Math.max(0, p));
    var antes = s.hasAttribute("data-passo") ? passoDe(s) : n;
    s.setAttribute("data-passo", p);
    Array.prototype.forEach.call(s.querySelectorAll("[data-p]"), function (el) {
      var k = parseInt(el.getAttribute("data-p"), 10) || 0;
      el.classList.toggle("visto", n === 0 || k <= p);
      el.classList.toggle("agora", n > 0 && k === p);
      if (animar && k === p && p > antes) {
        if (el.hasAttribute("data-contar")) contarEl(el, contagem);
        Array.prototype.forEach.call(el.querySelectorAll("[data-contar]"), function (c) { contarEl(c, contagem); });
      }
    });
    if (s === slides[atual]) {
      ultimoPassoEm = Date.now();
      indPassos.innerHTML = "";
      for (var k = 1; k <= n; k++) {
        var b = document.createElement("i");
        if (k <= p) b.className = "feito";
        indPassos.appendChild(b);
      }
      indPassos.classList.toggle("vazio", n === 0);
      indPassos.style.right = (150 + (contador.offsetWidth || 120) + 26) + "px";
    }
  }

  var semMovimento = false;
  (function () {
    var q = location.search || "", guardado = null;
    try { guardado = sessionStorage.getItem("pitchSemMovimento"); } catch (e) {}
    if (/[?&]semmovimento=1\b/.test(q)) semMovimento = true;
    else if (/[?&]movimento=1\b/.test(q)) semMovimento = false;
    else semMovimento = guardado === "1";
    try { sessionStorage.setItem("pitchSemMovimento", semMovimento ? "1" : "0"); } catch (e) {}
    document.documentElement.classList.toggle("sem-mov", semMovimento);
  })();
  var cenaDoSlide = -1;
  function tocar(v) {
    if (!v || semMovimento) return;
    try { v.currentTime = 0; } catch (e) {}
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function retomar() {
    if (semMovimento) return;
    Array.prototype.forEach.call(slides[atual].querySelectorAll(".cena-3d:not(.cena-oculta) video"), function (v) {
      if (v.paused && !v.ended) {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
    });
  }
  function alternarMovimento(valor) {
    semMovimento = typeof valor === "boolean" ? valor : !semMovimento;
    try { sessionStorage.setItem("pitchSemMovimento", semMovimento ? "1" : "0"); } catch (e) {}
    document.documentElement.classList.toggle("sem-mov", semMovimento);
    definirPasso(slides[atual], passosDe(slides[atual]));
    if (typeof contar === "function") contar(atual);
    Array.prototype.forEach.call(document.querySelectorAll(".cena-3d video"), function (v) {
      if (semMovimento) { v.pause(); return; }
      if (v.readyState >= 2) v.classList.add("pronto");
    });
    if (!semMovimento) {
      Array.prototype.forEach.call(slides[atual].querySelectorAll(".cena-3d:not(.cena-oculta) video"), tocar);
    }
  }
  window.pitchMovimento = alternarMovimento;
  function parar(v) {
    if (!v) return;
    v.pause();
    try { v.currentTime = 0; } catch (e) {}
  }
  Array.prototype.forEach.call(document.querySelectorAll(".cena-3d video"), function (v) {
    var pronto = function () { v.classList.add("pronto"); };
    if (v.readyState >= 2) pronto();
    v.addEventListener("loadeddata", pronto);
    v.addEventListener("error", function () { v.classList.remove("pronto"); });
    var laco = parseFloat(v.getAttribute("data-laco"));
    if (laco >= 0) v.addEventListener("ended", function () {
      try { v.currentTime = laco; } catch (e) {}
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  });
  var timersCena = [];
  function depois(seg, fn) { timersCena.push(setTimeout(fn, seg * 1000)); }
  function trocarCena(de, para) {
    tocar(para.querySelector("video"));
    para.classList.remove("cena-oculta");
    if (de && de !== para) {
      de.classList.add("cena-oculta");
      depois(0.9, function () { parar(de.querySelector("video")); });
    }
  }
  function cicloCenas(cs) {
    var ult = cs[cs.length - 1], fim = 0;
    cs.slice(1).forEach(function (c, j) {
      fim = parseFloat(c.getAttribute("data-entra")) || 5;
      depois(fim, function () { trocarCena(cs[j], c); });
    });
    var volta = parseFloat(ult.getAttribute("data-volta"));
    if (volta > 0) depois(fim + volta, function () { trocarCena(ult, cs[0]); cicloCenas(cs); });
  }
  function cenas(i) {
    if (i === cenaDoSlide) return;
    cenaDoSlide = i;
    timersCena.forEach(clearTimeout); timersCena = [];
    slides.forEach(function (s, k) {
      var cs = Array.prototype.slice.call(s.querySelectorAll(".cena-3d"));
      var seq = cs.length > 1 && cs.slice(1).every(function (c) { return c.hasAttribute("data-entra"); });
      if (seq) cs.forEach(function (c, j) { c.classList.toggle("cena-oculta", j > 0); });
      cs.forEach(function (c) {
        var v = c.querySelector("video");
        if (k === i && !c.classList.contains("cena-oculta")) tocar(v); else parar(v);
      });
      if (k === i && seq) cicloCenas(cs);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("h1, h2"), function (h) {
    var n = 0;
    (function varrer(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 3) {
          var partes = f.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
          partes.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var s = document.createElement("span");
            s.className = "pal"; s.style.setProperty("--i", n++); s.textContent = p;
            frag.appendChild(s);
          });
          no.replaceChild(frag, f);
        } else if (f.nodeType === 1) varrer(f);
      });
    })(h);
  });
  var contagem = 0;
  Array.prototype.forEach.call(document.querySelectorAll("[data-contar]"), function (el) {
    var final = el.textContent.trim();
    el.setAttribute("data-final", final);
    el.innerHTML = '<span class="cont"></span>';
    el.firstChild.textContent = final;
  });
  function milhar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function contar(i) {
    var minha = ++contagem;
    Array.prototype.forEach.call(slides[i].querySelectorAll("[data-contar]"), function (el) {
      var oculto = el.closest("[data-p]:not(.visto)");
      if (oculto) { el.firstChild.style.minWidth = ""; el.firstChild.style.visibility = ""; el.firstChild.textContent = el.getAttribute("data-final"); return; }
      contarEl(el, minha);
    });
  }
  function contarEl(el, minha) {
    var tok = el._tok = (el._tok || 0) + 1;
    (function () {
      var span = el.firstChild, final = el.getAttribute("data-final"), m = /^(\D*)(\d{1,3}(?:\.\d{3})+|\d+)(\D*)$/.exec(final);
      span.style.minWidth = ""; span.style.visibility = ""; span.textContent = final;
      if (!m || semMovimento) return;
      span.style.minWidth = span.offsetWidth + "px";
      var ponto = m[2].indexOf(".") >= 0, alvo = parseInt(m[2].replace(/\./g, ""), 10), ini = null, dur = 1000;
      var atraso = 150 + (parseFloat(el.getAttribute("data-atraso")) || 0) * 1000;
      var fmtN = function (n) { return ponto ? milhar(n) : String(n); };
      span.textContent = m[1] + "0" + m[3];
      if (atraso > 150) span.style.visibility = "hidden";
      (function quadro(t) {
        if (minha !== contagem || tok !== el._tok || semMovimento) { span.style.visibility = ""; span.textContent = final; return; }
        if (ini === null) ini = t;
        if (t - ini >= atraso) span.style.visibility = "";
        var p = Math.min(1, Math.max(0, (t - ini - atraso) / dur)), e = 1 - Math.pow(1 - p, 3);
        span.textContent = p >= 1 ? final : m[1] + fmtN(Math.round(alvo * e)) + m[3];
        if (p < 1) requestAnimationFrame(quadro);
      })(performance.now());
    })();
  }
  function mostrar(i, passo) {
    if (i < 0) i = 0;
    if (i > total - 1) i = total - 1;
    atual = i;
    entrouEm = Date.now();
    cenas(i);
    slides.forEach(function (s, k) {
      s.classList.toggle("ativo", k === i);
      if (k !== i) definirPasso(s, passosDe(s));
    });
    definirPasso(slides[i], typeof passo === "number" ? passo : passosDe(slides[i]));
    contar(i);
    var pct = total > 1 ? (i / (total - 1)) * 100 : 100;
    barra.style.width = pct + "%";
    contador.textContent = dois(i + 1) + " / " + dois(total);
    var h = "#" + (i + 1);
    if (location.hash !== h) {
      try { history.replaceState(null, "", h); } catch (e) { location.hash = h; }
    }
    publicar();
  }

  function proximo() {
    var s = slides[atual];
    if (passoDe(s) < passosDe(s)) { definirPasso(s, passoDe(s) + 1, true); publicar(); return; }
    if (atual < total - 1) mostrar(atual + 1, 0);
  }
  function anterior() {
    var s = slides[atual];
    if (passoDe(s) > 0) { definirPasso(s, passoDe(s) - 1); publicar(); return; }
    if (atual > 0) mostrar(atual - 1);
  }

  function telaCheia() {
    var d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    } else {
      var f = el.requestFullscreen || el.webkitRequestFullscreen;
      if (f) { var p = f.call(el); if (p && p.catch) p.catch(function () {}); }
    }
  }

  ["keydown", "pointerdown", "click", "touchend"].forEach(function (t) {
    document.addEventListener(t, retomar, true);
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
    switch (ev.key) {
      case "m": case "M": ev.preventDefault(); alternarMovimento(); break;
      case "ArrowRight": case "ArrowDown": case " ": case "PageDown": case "Enter":
        ev.preventDefault(); proximo(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "Backspace":
        ev.preventDefault(); anterior(); break;
      case "Home": ev.preventDefault(); mostrar(0); break;
      case "End": ev.preventDefault(); mostrar(total - 1); break;
      case "f": case "F": ev.preventDefault(); telaCheia(); break;
      case "p": case "P": ev.preventDefault(); if (!ev.repeat) alternarPainel(); break;
      case "j": case "J": ev.preventDefault(); if (!ev.repeat) abrirJanela(); break;
      case "t": case "T": ev.preventDefault(); if (!ev.repeat) alternarCron(); break;
      case "r": case "R": ev.preventDefault(); if (!ev.repeat) zerarCron(); break;
      case "a": case "A": ev.preventDefault(); if (!ev.repeat) alternarAuto(); break;
      case "h": case "H": case "?": ev.preventDefault(); if (!ev.repeat) alternarAjuda(); break;
      case "Escape": fecharPaineis(); break;
    }
  });

  document.addEventListener("click", function (ev) {
    if (ev.target.closest && ev.target.closest("a, button, #painel, #ajuda")) return;
    if (soPainel) return;
    if (ev.clientX >= window.innerWidth / 2) proximo(); else anterior();
  });

  var tx = null, ty = null;
  document.addEventListener("touchstart", function (ev) {
    var t = ev.changedTouches[0]; tx = t.clientX; ty = t.clientY;
  }, { passive: true });
  document.addEventListener("touchend", function (ev) {
    if (tx === null) return;
    var t = ev.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    tx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      ev.preventDefault();
      if (dx < 0) proximo(); else anterior();
    }
  }, { passive: false });

  var ID = Math.random().toString(36).slice(2, 8), contSeq = 0, vistos = {};
  var LIM_AVISO = 150000, LIM_FIM = 180000;
  var cron = { rod: false, acum: 0, ini: 0 };
  var autoAv = false, aplicando = false, sincronizado = !soPainel, entrouEm = Date.now();
  var janela = null, rArmado = 0, ultimoEl = 0, msgTimer = 0, avisoTimer = 0;
  var tempos = slides.map(function (s) { return parseFloat(s.getAttribute("data-tempo")) || 0; });
  var acumFim = [];
  tempos.reduce(function (a, t, k) { acumFim[k] = a + t; return a + t; }, 0);
  var canal = null;
  try { if (window.BroadcastChannel) canal = new BroadcastChannel("pitch-teraboard"); } catch (e) {}

  function elapsed() { return cron.acum + (cron.rod ? Date.now() - cron.ini : 0); }
  function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + dois(s % 60); }
  function tituloDe(i) {
    var h = slides[i] && slides[i].querySelector("h1, h2");
    return h ? h.textContent.replace(/\s+/g, " ").trim() : "Slide " + (i + 1);
  }
  function falaDe(i) {
    var a = slides[i].querySelector(".notas");
    var t = a ? a.textContent.replace(/\[CONFIRMAR\][^\n]*/g, "").replace(/\s+/g, " ").trim() : "";
    return t ? t.split(/\s+\/\s+/) : [];
  }
  function deixaDe(i, k) {
    var partes = falaDe(i).join(" ").split("[→]");
    var t = (partes[k] || "").replace(/\s+/g, " ").trim(), m = /^.*?[.?!:](?=\s|$)/.exec(t);
    return m ? m[0] : t;
  }
  function tempoPasso(s, k) {
    var lista = (s.getAttribute("data-passos-t") || "").trim().split(/\s+/).map(parseFloat), n = passosDe(s);
    var t = lista[k - 1];
    return t >= 0 ? t : (parseFloat(s.getAttribute("data-tempo")) || 0) * k / (n + 1);
  }

  var painel = document.createElement("div");
  painel.id = "painel"; painel.hidden = !soPainel;
  painel.innerHTML = '<div class="p-topo"><span class="p-rel" id="p-rel">0:00</span><span class="p-est" id="p-est"></span></div>' +
    '<div class="p-linha" id="p-slide"></div><div class="p-passo" id="p-passo" hidden></div><div id="p-fala"></div>' +
    '<div class="p-prox">Próximo: <b id="p-prox"></b></div><div id="p-msg"></div>';
  document.body.appendChild(painel);
  var ajuda = document.createElement("div");
  ajuda.id = "ajuda"; ajuda.hidden = true;
  ajuda.innerHTML = '<b>→ ␣ Enter</b>próximo destaque / slide<br><b>← Backspace</b>desfaz o destaque / volta<br><b>Home / End</b>primeiro / último<br><b>F</b>tela cheia<br><b>M</b>movimento liga/desliga<br>' +
    '<b>P</b>painel do apresentador<br><b>J</b>janela do apresentador<br><b>T</b>cronômetro inicia/pausa<br><b>R R</b>zera (2 toques em 1,5 s)<br>' +
    '<b>A</b>auto-avanço liga/desliga<br><b>H ou ?</b>esta ajuda<br><b>Esc</b>fecha painel e ajuda';
  document.body.appendChild(ajuda);
  var elRel = document.getElementById("p-rel"), elEst = document.getElementById("p-est"), elSlide = document.getElementById("p-slide"),
      elFala = document.getElementById("p-fala"), elProx = document.getElementById("p-prox"), elMsg = document.getElementById("p-msg"),
      elPasso = document.getElementById("p-passo");

  function dica(t) {
    elMsg.textContent = t; clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { elMsg.textContent = ""; }, 2500);
  }
  var falaDoSlide = -1;
  function atualizarPainel() {
    if (painel.hidden) return;
    var el = elapsed() / 1000;
    elRel.textContent = fmt(el);
    elRel.className = "p-rel" + (el >= 180 ? " vermelho" : el >= 150 ? " ambar" : "");
    elEst.innerHTML = (cron.rod ? "<b>rodando</b>" : (el > 0 ? "pausado" : "parado (T inicia)")) + "<br>auto-avanço: " +
      (autoAv ? "<b>LIGADO</b>" + (cron.rod ? "" : " (espera T)") : "desligado");
    var nP = passosDe(slides[atual]), pA = passoDe(slides[atual]);
    var passo = nP > 0 ? " · passo <b>" + pA + "/" + nP + "</b>" : "";
    elSlide.innerHTML = "slide <b>" + (atual + 1) + "/" + total + "</b>" + passo + " · previsto <b>" + fmt(tempos[atual]) +
      "</b> · acumulado previsto <b>" + fmt(acumFim[atual]) + "</b>";
    if (falaDoSlide !== atual) {
      falaDoSlide = atual;
      elFala.innerHTML = "";
      var nMarca = 0;
      falaDe(atual).forEach(function (t) {
        var p = document.createElement("p");
        t.split("[→]").forEach(function (pedaco, j) {
          if (j > 0) { var mk = document.createElement("span"); mk.className = "p-mk"; mk.setAttribute("data-k", ++nMarca); mk.textContent = "→" + nMarca; p.appendChild(mk); p.appendChild(document.createTextNode(" ")); }
          p.appendChild(document.createTextNode(j > 0 ? pedaco.replace(/^\s+/, "") : pedaco));
        });
        elFala.appendChild(p);
      });
      elProx.textContent = atual < total - 1 ? tituloDe(atual + 1) : "(fim)";
    }
    elPasso.hidden = nP === 0;
    if (nP > 0) {
      elPasso.innerHTML = pA < nP
        ? "Aperte <b>→</b> (passo " + (pA + 1) + "/" + nP + ") em: <q></q>"
        : "Todos os destaques na tela · <b>→</b> vai ao próximo slide";
      if (pA < nP) elPasso.querySelector("q").textContent = deixaDe(atual, pA + 1);
    }
    Array.prototype.forEach.call(elFala.querySelectorAll(".p-mk"), function (mk) {
      var k = +mk.getAttribute("data-k");
      mk.className = "p-mk" + (nP === 0 ? " p-mk-off" : k <= pA ? " feito" : k === pA + 1 ? " proximo" : "");
    });
  }

  function avisar() {
    barra.classList.add("aviso"); painel.classList.add("aviso");
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function () { barra.classList.remove("aviso"); painel.classList.remove("aviso"); }, 2000);
  }

  function enviar(m) {
    if (canal) { try { canal.postMessage(m); } catch (e) {} }
    try { localStorage.setItem("pitchSync", JSON.stringify(m)); } catch (e) {}
    try { if (janela && !janela.closed) janela.postMessage(m, "*"); } catch (e) {}
    try { if (window.opener && window.opener !== window) window.opener.postMessage(m, "*"); } catch (e) {}
  }
  function publicar() {
    if (aplicando || !sincronizado) return;
    var m = { pitch: 1, id: ID + (++contSeq), de: ID, slide: atual, passo: passoDe(slides[atual]), cron: cron, auto: autoAv };
    try { localStorage.setItem("pitchEstado", JSON.stringify(m)); } catch (e) {}
    enviar(m);
    atualizarPainel();
  }
  function aplicar(m) {
    aplicando = true;
    try {
      cron = { rod: !!m.cron.rod, acum: +m.cron.acum || 0, ini: +m.cron.ini || 0 };
      autoAv = !!m.auto;
      var mp = typeof m.passo === "number" ? m.passo : undefined;
      if (m.slide >= 0 && m.slide < total && m.slide !== atual) mostrar(m.slide, mp);
      else if (mp !== undefined && mp !== passoDe(slides[atual])) definirPasso(slides[atual], mp, mp > passoDe(slides[atual]));
    } finally { aplicando = false; }
    atualizarPainel();
  }
  function receber(m) {
    if (!m || !m.pitch || m.de === ID || vistos[m.id]) return;
    vistos[m.id] = 1;
    if (m.pedir) { publicar(); return; }
    sincronizado = true;
    aplicar(m);
  }
  if (canal) canal.onmessage = function (ev) { receber(ev.data); };
  window.addEventListener("storage", function (ev) {
    if (ev.key !== "pitchSync" || !ev.newValue) return;
    try { receber(JSON.parse(ev.newValue)); } catch (e) {}
  });
  window.addEventListener("message", function (ev) { receber(ev.data); });

  function alternarCron() {
    if (cron.rod) { cron.acum = elapsed(); cron.rod = false; } else { cron.ini = Date.now(); cron.rod = true; }
    publicar();
  }
  function zerarCron() {
    if (Date.now() - rArmado < 1500) {
      rArmado = 0; cron = { rod: false, acum: 0, ini: 0 }; ultimoEl = 0; dica("Cronômetro zerado");
      publicar();
    } else { rArmado = Date.now(); dica("Aperte R de novo para zerar"); }
  }
  function alternarAuto() { autoAv = !autoAv; dica("Auto-avanço " + (autoAv ? "ligado" : "desligado")); publicar(); }
  function alternarPainel() { if (soPainel) return; painel.hidden = !painel.hidden; falaDoSlide = -1; atualizarPainel(); }
  function alternarAjuda() { ajuda.hidden = !ajuda.hidden; }
  function fecharPaineis() { ajuda.hidden = true; if (!soPainel) painel.hidden = true; }
  function abrirJanela() {
    if (soPainel) return;
    if (janela && !janela.closed) { janela.focus(); return; }
    var base = location.href.split("#")[0].split("?")[0];
    try { janela = window.open(base + "?painel=1#" + (atual + 1), "pitchApresentador", "width=1100,height=760"); } catch (e) { janela = null; }
    if (!janela) { painel.hidden = false; atualizarPainel(); dica("Janela bloqueada: use o painel (P)"); }
  }

  setInterval(function () {
    var el = elapsed();
    if (cron.rod && ultimoEl < LIM_AVISO && el >= LIM_AVISO) avisar();
    ultimoEl = el;
    atualizarPainel();
    if (autoAv && cron.rod && !aplicando) {
      var minimo = 1.5;
      Array.prototype.forEach.call(slides[atual].querySelectorAll(".cena-3d[data-entra]"), function (c) {
        minimo = Math.max(minimo, (parseFloat(c.getAttribute("data-entra")) || 0) + 1.5);
      });
      if (Date.now() - entrouEm >= minimo * 1000) {
        var s = slides[atual], sec = el / 1000, nP = passosDe(s), pA = passoDe(s), ini = acumFim[atual] - tempos[atual];
        if (pA < nP) { if (sec >= ini + tempoPasso(s, pA + 1) && Date.now() - ultimoPassoEm >= 1000) proximo(); }
        else if (atual < total - 1 && sec >= acumFim[atual]) proximo();
      }
    }
  }, 250);

  function iniciarPainel() {
    try { var salvo = JSON.parse(localStorage.getItem("pitchEstado") || "null"); if (salvo && salvo.pitch) { sincronizado = true; aplicar(salvo); } } catch (e) {}
    enviar({ pitch: 1, id: ID + "p", de: ID, pedir: 1 });
    setTimeout(function () { sincronizado = true; }, 1500);
  }

  window.addEventListener("resize", escalar);
  window.addEventListener("hashchange", function () {
    var n = parseInt(location.hash.slice(1), 10);
    if (n >= 1 && n <= total && n - 1 !== atual) mostrar(n - 1);
  });

  escalar();
  var inicial = parseInt(location.hash.slice(1), 10);
  mostrar(inicial >= 1 && inicial <= total ? inicial - 1 : 0);
  if (soPainel) iniciarPainel();
})();
