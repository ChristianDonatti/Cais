/* Editor de notas com formatação: negrito, checklist e lista com bolinhas.
   O texto é guardado num formato simples, para sincronizar com o celular e com versões antigas:
     **negrito**      - [ ] tarefa      - [x] tarefa feita      - item com bolinha
   Na tela, a pessoa vê tudo já formatado, sem esses símbolos. */
(function (root) {
  "use strict";

  var TYPES = { p: "", ul: "- ", todo: "- [ ] " };

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function inlineHtml(s) {
    return esc(s).replace(/\*\*([^*\n]+?)\*\*/g, "<b>$1</b>");
  }
  /* Uma linha do texto guardado: tipo, se está marcada e o conteúdo. */
  function parseLine(line) {
    var m = /^\s*[-*•]\s\[( |x|X)\]\s?(.*)$/.exec(line);
    if (m) return { t: "todo", done: m[1] !== " ", text: m[2] };
    m = /^\s*[-*•]\s(.*)$/.exec(line);
    if (m) return { t: "ul", done: false, text: m[1] };
    return { t: "p", done: false, text: line };
  }
  function lineHtml(l) {
    return '<div class="ln" data-t="' + l.t + '"' + (l.done ? ' data-done="1"' : "") + ">" + (l.text ? inlineHtml(l.text) : "<br>") + "</div>";
  }
  function toHtml(md) {
    return String(md == null ? "" : md).split("\n").map(function (x) { return lineHtml(parseLine(x)); }).join("");
  }

  /* Conteúdo de uma linha da tela de volta para o formato guardado. */
  function isBold(el) {
    if (el.tagName === "B" || el.tagName === "STRONG") return true;
    var w = el.style && el.style.fontWeight;
    return w === "bold" || Number(w) >= 600;
  }
  function inlineMd(node, bold) {
    var out = "";
    node.childNodes.forEach(function (c) {
      if (c.nodeType === 3) { out += c.nodeValue.replace(/ /g, " ").replace(/​/g, ""); return; }
      if (c.nodeType !== 1 || c.tagName === "BR") return;
      if (!bold && isBold(c)) {
        var inner = inlineMd(c, true);
        // Os espaços das pontas ficam fora do negrito, senão o formato não fecha certo.
        var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner);
        out += m[2] ? m[1] + "**" + m[2] + "**" + m[3] : inner;
      } else out += inlineMd(c, bold);
    });
    return out;
  }
  function lineMd(div) {
    var t = div.getAttribute("data-t") || "p";
    var text = inlineMd(div, false).replace(/\*\*\*\*/g, "");
    if (t === "todo") return (div.getAttribute("data-done") ? "- [x] " : "- [ ] ") + text;
    if (t === "ul") return "- " + text;
    return text;
  }

  function create(el, opts) {
    opts = opts || {};
    el.classList.add("nedit");
    el.contentEditable = "true";
    el.spellcheck = true;
    if (opts.placeholder) el.setAttribute("data-ph", opts.placeholder);
    var last = "";

    function emit() {
      normalize();
      var md = getText();
      el.classList.toggle("empty", md === "");
      if (md !== last) { last = md; if (opts.onChange) opts.onChange(md); }
    }
    /* O navegador às vezes cria texto solto ou linhas dentro de linhas: deixa tudo como uma linha por div. */
    function normalize() {
      var kids = Array.prototype.slice.call(el.childNodes);
      var pending = null;
      kids.forEach(function (k) {
        var isLine = k.nodeType === 1 && k.tagName === "DIV";
        if (!isLine) {
          if (k.nodeType === 3 && !k.nodeValue.length) { el.removeChild(k); return; }
          if (!pending) { pending = document.createElement("div"); pending.className = "ln"; pending.setAttribute("data-t", "p"); el.insertBefore(pending, k); }
          pending.appendChild(k);
          return;
        }
        pending = null;
        if (!k.classList.contains("ln")) k.classList.add("ln");
        if (!k.getAttribute("data-t")) k.setAttribute("data-t", "p");
        var inner = k.querySelectorAll(":scope > div");
        if (inner.length) {
          // Linha com linhas dentro (aparece ao colar): espalha para o mesmo nível.
          var after = k.nextSibling;
          Array.prototype.slice.call(inner).forEach(function (d) {
            d.classList.add("ln");
            if (!d.getAttribute("data-t")) d.setAttribute("data-t", "p");
            el.insertBefore(d, after);
          });
        }
      });
      if (!el.firstChild) el.innerHTML = '<div class="ln" data-t="p"><br></div>';
    }
    function getText() {
      var lines = [];
      el.querySelectorAll(":scope > div").forEach(function (d) { lines.push(lineMd(d)); });
      while (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
      if (lines.length === 1 && lines[0] === "") return "";
      return lines.join("\n");
    }
    function setText(md) {
      last = String(md == null ? "" : md);
      el.innerHTML = toHtml(last);
      el.classList.toggle("empty", last === "");
    }
    function lineOf(node) {
      while (node && node.parentNode !== el) node = node.parentNode;
      return node && node.nodeType === 1 ? node : null;
    }
    function selectedLines() {
      var sel = window.getSelection();
      if (!sel.rangeCount || !el.contains(sel.anchorNode)) return [];
      var a = lineOf(sel.anchorNode), b = lineOf(sel.focusNode);
      if (!a || !b) return [];
      var all = Array.prototype.slice.call(el.children), i = all.indexOf(a), j = all.indexOf(b);
      if (i > j) { var x = i; i = j; j = x; }
      return all.slice(i, j + 1);
    }
    function atLineStart(line) {
      var sel = window.getSelection();
      if (!sel.rangeCount || !sel.isCollapsed) return false;
      var r = document.createRange();
      r.selectNodeContents(line);
      r.setEnd(sel.anchorNode, sel.anchorOffset);
      return r.toString().replace(/​/g, "") === "";
    }
    function lineEmpty(line) { return line.textContent.replace(/[​\s]/g, "") === ""; }
    function setType(line, t) {
      line.setAttribute("data-t", t);
      if (t !== "todo") line.removeAttribute("data-done");
    }

    /* Botões da barra: liga ou desliga checklist e bolinhas nas linhas selecionadas. */
    function toggleList(t) {
      el.focus();
      var lines = selectedLines();
      if (!lines.length) { var l = lineOf(window.getSelection().anchorNode) || el.lastElementChild; if (l) lines = [l]; }
      var all = lines.every(function (l) { return l.getAttribute("data-t") === t; });
      lines.forEach(function (l) { setType(l, all ? "p" : t); });
      emit();
    }
    function bold() {
      el.focus();
      try { document.execCommand("styleWithCSS", false, false); } catch (e) {}
      document.execCommand("bold");
      emit();
    }

    el.addEventListener("input", function (e) {
      // Linha nova criada com Enter não herda a marcação de "feito".
      if (e.inputType === "insertParagraph") {
        var l = lineOf(window.getSelection().anchorNode);
        if (l) l.removeAttribute("data-done");
      }
      // Atalhos digitados: "- " ou "* " vira bolinha, "[] " ou "[ ] " vira checklist.
      if (e.inputType === "insertText" && e.data === " ") {
        var line = lineOf(window.getSelection().anchorNode);
        if (line && line.getAttribute("data-t") === "p") {
          var txt = line.textContent.replace(/ /g, " ");
          var kind = /^\[ ?\] $/.test(txt) ? "todo" : /^[-*•] $/.test(txt) ? "ul" : /^[-*•] \[ ?\] $/.test(txt) ? "todo" : "";
          if (kind) { setType(line, kind); line.innerHTML = "<br>"; placeCaret(line); }
        }
      }
      emit();
    });
    function placeCaret(line) {
      var r = document.createRange(); r.setStart(line, 0); r.collapse(true);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    el.addEventListener("keydown", function (e) {
      var mod = e.ctrlKey || e.metaKey;
      if (mod && !e.shiftKey && (e.key === "b" || e.key === "B")) { e.preventDefault(); bold(); return; }
      if (mod && e.shiftKey && (e.key === "L" || e.key === "l" || e.code === "Digit9")) { e.preventDefault(); toggleList("todo"); return; }
      if (mod && e.shiftKey && (e.code === "Digit8")) { e.preventDefault(); toggleList("ul"); return; }
      if (e.key === "Enter" && !e.shiftKey) {
        var line = lineOf(window.getSelection().anchorNode);
        // Enter numa linha de lista vazia sai da lista.
        if (line && line.getAttribute("data-t") !== "p" && lineEmpty(line)) { e.preventDefault(); setType(line, "p"); emit(); }
        return;
      }
      if (e.key === "Backspace") {
        var ln = lineOf(window.getSelection().anchorNode);
        // Apagar no começo de um item tira a bolinha ou a caixa antes de juntar as linhas.
        if (ln && ln.getAttribute("data-t") !== "p" && atLineStart(ln)) { e.preventDefault(); setType(ln, "p"); emit(); }
      }
    });
    /* Clique na caixinha marca ou desmarca, sem mexer no cursor. */
    el.addEventListener("mousedown", function (e) {
      var line = lineOf(e.target);
      if (!line || line.getAttribute("data-t") !== "todo") return;
      var r = line.getBoundingClientRect();
      if (e.clientX - r.left > 24) return;
      e.preventDefault();
      if (line.getAttribute("data-done")) line.removeAttribute("data-done"); else line.setAttribute("data-done", "1");
      emit();
    });
    el.addEventListener("mousemove", function (e) {
      var line = lineOf(e.target);
      el.classList.toggle("on-box", !!(line && line.getAttribute("data-t") === "todo" && e.clientX - line.getBoundingClientRect().left <= 24));
    });
    /* Colar sempre como texto, entendendo listas e negrito do texto colado. */
    el.addEventListener("paste", function (e) {
      var t = e.clipboardData && e.clipboardData.getData("text/plain");
      if (t == null) return;
      e.preventDefault();
      t = t.replace(/\r\n?/g, "\n");
      if (t.indexOf("\n") < 0) { document.execCommand("insertText", false, t); return; }
      document.execCommand("insertHTML", false, toHtml(t));
      emit();
    });

    setText(opts.text || "");
    return {
      el: el, getText: getText, setText: setText, bold: bold, toggleList: toggleList,
      focus: function (atEnd) {
        el.focus();
        if (atEnd) { var r = document.createRange(); r.selectNodeContents(el); r.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
      },
      flush: emit
    };
  }

  /* Só para mostrar (sem editar). */
  function render(md) { return toHtml(md); }
  /* Texto simples, sem os símbolos de formatação (para prévias e buscas). */
  function plain(md) {
    return String(md || "").split("\n").map(function (l) { var p = parseLine(l); return (p.t === "todo" ? (p.done ? "☑ " : "☐ ") : p.t === "ul" ? "• " : "") + p.text.replace(/\*\*([^*\n]+?)\*\*/g, "$1"); }).join("\n");
  }

  root.NoteEdit = { create: create, render: render, plain: plain, parseLine: parseLine, TYPES: TYPES };
})(typeof window !== "undefined" ? window : this);
