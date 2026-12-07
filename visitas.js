/* Registra una visualización de la página actual.
   Incluir en las páginas PÚBLICAS (no en las de administración):*/
(function () {
    
    const base = document.currentScript
        ? document.currentScript.src.replace(/[^\/]*$/, "")
        : "";

    const pagina = location.pathname;

   
    try {
        if (sessionStorage.getItem("visita:" + pagina)) return;
        sessionStorage.setItem("visita:" + pagina, "1");
    } catch (e) {  }

    fetch(base + "registrar_visita.php?p=" + encodeURIComponent(pagina), { keepalive: true })
        .catch(function () { });
})();
