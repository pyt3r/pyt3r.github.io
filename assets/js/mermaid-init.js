(function () {
  var nodes = document.querySelectorAll(
    "pre.mermaid, code.language-mermaid, .language-mermaid code, .highlighter-rouge code.language-mermaid"
  );
  if (!nodes.length || typeof mermaid === "undefined") {
    return;
  }

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "dark",
    themeVariables: {
      darkMode: true,
      background: "#070814",
      primaryColor: "#10142c",
      primaryTextColor: "#f3efe6",
      primaryBorderColor: "#0000f2",
      lineColor: "#8ea0ff",
      secondaryColor: "#0b1024",
      tertiaryColor: "#12182f",
      fontFamily: "IBM Plex Sans, sans-serif"
    }
  });

  var seen = [];
  nodes.forEach(function (node, index) {
    var host =
      node.closest("figure.highlight, div.language-mermaid, div.highlighter-rouge, pre") ||
      node.parentElement;
    if (!host || seen.indexOf(host) !== -1) {
      return;
    }
    seen.push(host);

    var source = (node.textContent || "").trim();
    if (!source) {
      return;
    }

    var container = document.createElement("div");
    container.className = "mermaid-diagram";
    host.replaceWith(container);

    mermaid
      .render("mermaid-diagram-" + index, source)
      .then(function (result) {
        container.innerHTML = result.svg;
        var svg = container.querySelector("svg");
        if (svg) {
          var box = svg.viewBox && svg.viewBox.baseVal;
          svg.removeAttribute("width");
          svg.style.maxWidth = "none";
          svg.style.height = "auto";
          if (box && box.width) {
            svg.setAttribute("width", String(box.width));
            svg.setAttribute("height", String(box.height));
          }
        }
      })
      .catch(function () {
        container.textContent = source;
      });
  });
})();
