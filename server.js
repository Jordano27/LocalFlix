const http = require('http');
const fs = require('fs');
const path = require('path');
const formidable = require('formidable');

const PORT = 3000;
const VIDEOS_DIR = path.join(__dirname, 'videos');

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderModalHead() {
    return `
                <style>
                    body.lf-modal-lock { overflow: hidden; }

                    .lf-modal-root {
                        position: fixed;
                        inset: 0;
                        display: none;
                        align-items: center;
                        justify-content: center;
                        padding: 24px;
                        background: rgba(8, 10, 18, 0.72);
                        backdrop-filter: blur(12px);
                        z-index: 9999;
                    }

                    .lf-modal-root.is-open { display: flex; }

                    .lf-modal-card {
                        position: relative;
                        width: min(92vw, 460px);
                        padding: 24px;
                        border-radius: 20px;
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        background: linear-gradient(180deg, rgba(26, 26, 28, 0.98), rgba(14, 14, 16, 0.98));
                        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.65);
                        color: #f4f4f4;
                    }

                    .lf-modal-kicker {
                        margin-bottom: 12px;
                        color: #E50914;
                        font-size: 0.72rem;
                        font-weight: 700;
                        letter-spacing: 0.18em;
                        text-transform: uppercase;
                    }

                    .lf-modal-title {
                        margin: 0;
                        font-size: 1.35rem;
                        line-height: 1.2;
                    }

                    .lf-modal-message {
                        margin: 12px 0 0;
                        color: #b9b9b9;
                        line-height: 1.6;
                        font-size: 0.98rem;
                    }

                    .lf-modal-field {
                        margin-top: 18px;
                    }

                    .lf-modal-label {
                        display: block;
                        margin-bottom: 8px;
                        color: #9a9a9a;
                        font-size: 0.85rem;
                    }

                    .lf-modal-input {
                        width: 100%;
                        box-sizing: border-box;
                        background: #101010;
                        border: 1px solid #2b2b2b;
                        color: #fff;
                        padding: 14px 16px;
                        border-radius: 12px;
                        outline: none;
                        font-size: 0.98rem;
                        transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
                    }

                    .lf-modal-input:focus {
                        border-color: #E50914;
                        box-shadow: 0 0 0 3px rgba(229, 9, 20, 0.18);
                        background: #151515;
                    }

                    .lf-modal-actions {
                        display: flex;
                        justify-content: flex-end;
                        gap: 12px;
                        margin-top: 24px;
                        flex-wrap: wrap;
                    }

                    .lf-modal-btn {
                        appearance: none;
                        border: none;
                        border-radius: 12px;
                        padding: 12px 16px;
                        font-size: 0.95rem;
                        font-weight: 700;
                        cursor: pointer;
                        min-width: 108px;
                        transition: transform 0.1s ease, background 0.2s ease, border-color 0.2s ease, opacity 0.2s ease;
                    }

                    .lf-modal-btn:active {
                        transform: scale(0.98);
                    }

                    .lf-modal-btn-primary {
                        background: #E50914;
                        color: #fff;
                    }

                    .lf-modal-btn-primary:hover {
                        background: #b81d24;
                    }

                    .lf-modal-btn-secondary {
                        background: transparent;
                        color: #e5e5e5;
                        border: 1px solid #343434;
                    }

                    .lf-modal-btn-secondary:hover {
                        background: #222;
                        border-color: #4a4a4a;
                    }

                    .lf-modal-close {
                        position: absolute;
                        top: 16px;
                        right: 16px;
                        width: 36px;
                        height: 36px;
                        border-radius: 999px;
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        background: rgba(255, 255, 255, 0.03);
                        color: #cfcfcf;
                        display: grid;
                        place-items: center;
                        cursor: pointer;
                        font-size: 1.1rem;
                    }

                    .lf-modal-close:hover {
                        background: rgba(255, 255, 255, 0.08);
                    }

                    .lf-modal-card.is-error {
                        border-color: rgba(229, 9, 20, 0.28);
                    }
                </style>
                <script>
                    (function () {
                        var state = {
                            overlay: null,
                            card: null,
                            kicker: null,
                            title: null,
                            message: null,
                            fieldWrap: null,
                            label: null,
                            input: null,
                            cancelBtn: null,
                            confirmBtn: null,
                            closeBtn: null,
                            resolve: null,
                            mode: 'alert'
                        };

                        function ensure() {
                            if (state.overlay) {
                                return true;
                            }

                            state.overlay = document.getElementById('lf-modal-root');
                            if (!state.overlay) {
                                return false;
                            }

                            state.card = state.overlay.querySelector('.lf-modal-card');
                            state.kicker = document.getElementById('lf-modal-kicker');
                            state.title = document.getElementById('lf-modal-title');
                            state.message = document.getElementById('lf-modal-message');
                            state.fieldWrap = document.getElementById('lf-modal-field');
                            state.label = document.getElementById('lf-modal-label');
                            state.input = document.getElementById('lf-modal-input');
                            state.cancelBtn = document.getElementById('lf-modal-cancel');
                            state.confirmBtn = document.getElementById('lf-modal-confirm');
                            state.closeBtn = document.getElementById('lf-modal-close');

                            state.overlay.addEventListener('click', function (event) {
                                if (event.target === state.overlay) {
                                    if (state.mode === 'prompt') {
                                        close(null);
                                    } else if (state.mode === 'alert') {
                                        close(true);
                                    } else {
                                        close(false);
                                    }
                                }
                            });

                            state.cancelBtn.addEventListener('click', function () {
                                close(false);
                            });

                            state.confirmBtn.addEventListener('click', function () {
                                if (state.mode === 'prompt') {
                                    close(state.input.value);
                                    return;
                                }

                                close(true);
                            });

                            state.closeBtn.addEventListener('click', function () {
                                if (state.mode === 'prompt') {
                                    close(null);
                                } else if (state.mode === 'alert') {
                                    close(true);
                                } else {
                                    close(false);
                                }
                            });

                            document.addEventListener('keydown', function (event) {
                                if (!state.overlay || !state.overlay.classList.contains('is-open')) {
                                    return;
                                }

                                if (event.key === 'Escape') {
                                    event.preventDefault();
                                    if (state.mode === 'prompt') {
                                        close(null);
                                    } else if (state.mode === 'alert') {
                                        close(true);
                                    } else {
                                        close(false);
                                    }
                                }

                                if (event.key === 'Enter') {
                                    if (state.mode === 'prompt') {
                                        event.preventDefault();
                                        close(state.input.value);
                                    } else if (state.mode === 'confirm') {
                                        event.preventDefault();
                                        close(true);
                                    }
                                }
                            });

                            return true;
                        }

                        function close(result) {
                            if (!state.overlay || !state.resolve) {
                                return;
                            }

                            var resolver = state.resolve;
                            state.resolve = null;
                            state.overlay.classList.remove('is-open');
                            state.overlay.setAttribute('aria-hidden', 'true');
                            state.overlay.hidden = true;
                            document.body.classList.remove('lf-modal-lock');
                            resolver(result);
                        }

                        function open(options) {
                            options = options || {};

                            if (!ensure()) {
                                return Promise.resolve(null);
                            }

                            return new Promise(function (resolve) {
                                state.resolve = resolve;
                                state.mode = options.mode || 'alert';

                                state.card.classList.remove('is-error');
                                if (options.kind === 'error') {
                                    state.card.classList.add('is-error');
                                }

                                state.kicker.textContent = options.kicker || 'LOCALFLIX';
                                state.title.textContent = options.title || 'Aviso';
                                state.message.textContent = options.message || '';
                                state.input.value = options.value || '';
                                state.input.type = options.inputType || 'password';
                                state.input.placeholder = options.placeholder || '';
                                state.label.textContent = options.label || 'Digite o valor solicitado';
                                state.fieldWrap.style.display = state.mode === 'prompt' ? 'block' : 'none';
                                state.cancelBtn.style.display = state.mode === 'alert' ? 'none' : 'inline-flex';
                                state.confirmBtn.textContent = options.confirmText || (state.mode === 'alert' ? 'OK' : 'Confirmar');
                                state.cancelBtn.textContent = options.cancelText || 'Cancelar';
                                state.closeBtn.setAttribute('aria-label', 'Fechar modal');

                                state.overlay.hidden = false;
                                state.overlay.setAttribute('aria-hidden', 'false');
                                state.overlay.classList.add('is-open');
                                document.body.classList.add('lf-modal-lock');

                                setTimeout(function () {
                                    if (state.mode === 'prompt') {
                                        state.input.focus();
                                        state.input.select();
                                    } else {
                                        state.confirmBtn.focus();
                                    }
                                }, 0);
                            });
                        }

                        window.LocalflixModal = {
                            alert: function (options) {
                                return open({
                                    mode: 'alert',
                                    kicker: options && options.kicker,
                                    title: options && options.title,
                                    message: options && options.message,
                                    confirmText: options && options.confirmText,
                                    kind: options && options.kind
                                }).then(function () {
                                    return true;
                                });
                            },
                            confirm: function (options) {
                                return open({
                                    mode: 'confirm',
                                    kicker: options && options.kicker,
                                    title: options && options.title,
                                    message: options && options.message,
                                    confirmText: options && options.confirmText,
                                    cancelText: options && options.cancelText,
                                    kind: options && options.kind
                                }).then(function (result) {
                                    return result === true;
                                });
                            },
                            prompt: function (options) {
                                return open({
                                    mode: 'prompt',
                                    kicker: options && options.kicker,
                                    title: options && options.title,
                                    message: options && options.message,
                                    label: options && options.label,
                                    placeholder: options && options.placeholder,
                                    value: options && options.value,
                                    inputType: options && options.inputType,
                                    confirmText: options && options.confirmText,
                                    cancelText: options && options.cancelText
                                }).then(function (result) {
                                    return typeof result === 'string' ? result : null;
                                });
                            }
                        };
                    })();
                </script>
    `;
}

function renderModalRoot() {
    return `
                <div id="lf-modal-root" class="lf-modal-root" hidden aria-hidden="true">
                    <div class="lf-modal-card" role="dialog" aria-modal="true" aria-labelledby="lf-modal-title">
                        <button type="button" class="lf-modal-close" id="lf-modal-close" aria-label="Fechar modal">×</button>
                        <div class="lf-modal-kicker" id="lf-modal-kicker">LOCALFLIX</div>
                        <h2 class="lf-modal-title" id="lf-modal-title">Aviso</h2>
                        <p class="lf-modal-message" id="lf-modal-message"></p>
                        <div class="lf-modal-field" id="lf-modal-field" style="display: none;">
                            <label class="lf-modal-label" for="lf-modal-input" id="lf-modal-label">Senha</label>
                            <input id="lf-modal-input" class="lf-modal-input" type="password" autocomplete="off">
                        </div>
                        <div class="lf-modal-actions" id="lf-modal-actions">
                            <button type="button" class="lf-modal-btn lf-modal-btn-secondary" id="lf-modal-cancel">Cancelar</button>
                            <button type="button" class="lf-modal-btn lf-modal-btn-primary" id="lf-modal-confirm">OK</button>
                        </div>
                    </div>
                </div>
    `;
}

// Garante que a pasta principal de vídeos exista
if (!fs.existsSync(VIDEOS_DIR)) {
    fs.mkdirSync(VIDEOS_DIR);
}

http.createServer((req, res) => {
    const urlObj = new URL(req.url, `http://${req.headers.host}`);
    const pathname = urlObj.pathname;

    // 1. PÁGINA INICIAL: Exibe as Categorias como pastas clicáveis
    if (pathname === '/' || pathname === '/index.html') {
        const categories = fs.readdirSync(VIDEOS_DIR).filter(file => {
            return fs.statSync(path.join(VIDEOS_DIR, file)).isDirectory();
        });

        let categoryListHTML = '';

        if (categories.length === 0) {
            categoryListHTML = `
                <p style="color: #aaa;">Nenhuma categoria encontrada.</p>
            `;
        } else {
            categories.forEach(category => {
                categoryListHTML += `
                    <a href="/category?name=${encodeURIComponent(category)}" class="video-card-link">
                        <div class="video-card" data-title="${escapeHtml(category.toLowerCase())}">
                            <div class="folder-icon">📁</div>
                            <h3>${escapeHtml(category)}</h3>
                        </div>
                    </a>
                `;
            });
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>Meu Netflix Privado - Categorias</title>
                ${renderModalHead()}
                <style>
                    body { background: #141414; color: white; font-family: Arial, sans-serif; margin: 0; padding: 0; }
                    .main-header { background: #000000; display: flex; justify-content: space-between; align-items: center; padding: 15px 40px; box-shadow: 0 4px 10px rgba(0,0,0,0.5); gap: 20px; }
                    .logo { color: #E50914; font-size: 1.8rem; font-weight: bold; text-decoration: none; white-space: nowrap; }
                    .search-container { flex-grow: 1; max-width: 500px; }
                    .search-input { width: 100%; padding: 10px 15px; border: 1px solid #333; border-radius: 4px; background: #222; color: white; font-size: 1rem; outline: none; }
                    .search-input:focus { border-color: #E50914; background: #333; }
                    .admin-btn { background: #E50914; color: white; text-decoration: none; padding: 8px 16px; border-radius: 4px; font-weight: bold; display: flex; align-items: center; gap: 8px; white-space: nowrap; }
                    
                    .content { padding: 40px; text-align: center; }
                    .page-title { font-size: 1.5rem; color: #aaa; margin-bottom: 30px; text-align: left; }
                    
                    .container { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; }
                    .video-card { background: #181818; padding: 30px 20px; border-radius: 8px; width: 220px; border: 1px solid #282828; transition: 0.3s; text-align: center; }
                    .video-card:hover { transform: scale(1.05); border-color: #E50914; }
                    .folder-icon { font-size: 3.5rem; margin-bottom: 10px; }
                    .video-card h3 { margin: 10px 0; font-size: 1.2rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-transform: capitalize; }
                    
                    .video-card-link { text-decoration: none; color: inherit; }
                    .no-results { color: #aaa; font-style: italic; display: none; text-align: center; margin-top: 40px; font-size: 1.2rem; }
                </style>
            </head>
            <body>
                <header class="main-header">
                    <a href="/" class="logo">LOCALFLIX</a>
                    <div class="search-container">
                        <input type="text" id="search" class="search-input" placeholder="🔍 Pesquisar categoria...">
                    </div>
                    <a href="/admin" class="admin-btn">🔒 Área Restrita</a>
                </header>

                <div class="content">
                    <h2 class="page-title">Categorias disponíveis:</h2>
                    <div id="no-matches" class="no-results">Nenhuma categoria corresponde à sua pesquisa.</div>
                    <div class="container" id="category-container">${categoryListHTML}</div>
                </div>

                ${renderModalRoot()}

                <script>
                    window.addEventListener('DOMContentLoaded', () => {
                        const params = new URLSearchParams(window.location.search);
                        if (params.get('notice') === 'upload-success') {
                            const category = params.get('category') || 'Geral';
                            params.delete('notice');
                            params.delete('category');

                            const cleanQuery = params.toString();
                            const cleanUrl = cleanQuery ? window.location.pathname + '?' + cleanQuery : window.location.pathname;
                            window.history.replaceState({}, '', cleanUrl);

                            LocalflixModal.alert({
                                kicker: 'UPLOAD',
                                title: 'Vídeo salvo',
                                message: 'O vídeo foi salvo com sucesso na categoria "' + category + '".'
                            });
                        }
                    });

                    const searchInput = document.getElementById('search');
                    const cards = document.querySelectorAll('.video-card');
                    const noMatchesMsg = document.getElementById('no-matches');

                    searchInput.addEventListener('input', (e) => {
                        const searchTerm = e.target.value.toLowerCase().trim();
                        let totalMatches = 0;

                        cards.forEach(card => {
                            const title = card.getAttribute('data-title');
                            if (title.includes(searchTerm)) {
                                card.style.display = 'block';
                                totalMatches++;
                            } else {
                                card.style.display = 'none';
                            }
                        });

                        if (totalMatches === 0 && searchTerm !== '') {
                            noMatchesMsg.style.display = 'block';
                        } else {
                            noMatchesMsg.style.display = 'none';
                        }
                    });
                </script>
            </body>
            </html>
        `);
        return;
    }

    // 1.5 TELA DA CATEGORIA: Abre a pasta e lista os filmes como cards clicáveis
    if (pathname === '/category') {
        const categoryName = urlObj.searchParams.get('name');
        const categoryPath = path.join(VIDEOS_DIR, categoryName || '');

        if (!categoryName || !categoryPath.startsWith(VIDEOS_DIR) || !fs.existsSync(categoryPath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            return res.end('Categoria não encontrada.');
        }

        const files = fs.readdirSync(categoryPath).filter(file => file.endsWith('.mp4'));
        let videoListHTML = '';

        if (files.length === 0) {
            videoListHTML = '<p style="color: #aaa;">Nenhum vídeo nesta categoria ainda.</p>';
        } else {
            files.forEach(file => {
                const videoTitle = file.replace('.mp4', '');
                videoListHTML += `
                    <div class="movie-item" data-title="${escapeHtml(videoTitle.toLowerCase())}">
                        <a href="/player?category=${encodeURIComponent(categoryName)}&name=${encodeURIComponent(file)}" class="video-card-link">
                            <div class="video-card">
                                <div style="font-size: 3.5rem; margin-bottom: 10px;">🎬</div>
                                <h3>${escapeHtml(videoTitle)}</h3>
                            </div>
                        </a>
                        <form class="delete-form" action="/delete" method="POST" data-video-title="${escapeHtml(videoTitle)}">
                            <input type="hidden" name="category" value="${categoryName}">
                            <input type="hidden" name="name" value="${file}">
                            <button type="submit" class="delete-btn">🗑️</button>
                        </form>
                    </div>
                `;
            });
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>Categoria: ${escapeHtml(categoryName)}</title>
                ${renderModalHead()}
                <style>
                    body { background: #141414; color: white; font-family: Arial, sans-serif; margin: 0; padding: 0; }
                    .main-header { background: #000000; display: flex; justify-content: space-between; align-items: center; padding: 15px 40px; box-shadow: 0 4px 10px rgba(0,0,0,0.5); }
                    .logo { color: #E50914; font-size: 1.8rem; font-weight: bold; text-decoration: none; }
                    .search-input { width: 300px; padding: 10px 15px; border: 1px solid #333; border-radius: 4px; background: #222; color: white; }
                    
                    .content { padding: 40px; text-align: center; }
                    .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 30px; }
                    .page-title { font-size: 1.5rem; color: #fff; margin: 0; text-transform: capitalize; }
                    .back-link { color: #aaa; text-decoration: none; font-size: 1rem; }
                    .back-link:hover { color: #fff; }
                    
                    .container { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; }
                    .movie-item { position: relative; width: 220px; }
                    .video-card { background: #181818; padding: 25px 20px 60px; border-radius: 8px; width: 100%; min-height: 180px; border: 1px solid #282828; transition: 0.3s; text-align: center; box-sizing: border-box; }
                    .video-card:hover { transform: scale(1.05); border-color: #E50914; }
                    .video-card h3 { margin: 10px 0; font-size: 1.1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
                    
                    .video-card-link { text-decoration: none; color: inherit; display: block; }
                    .delete-form { position: absolute; right: 10px; bottom: 10px; margin: 0; }
                    .delete-btn { background: #333; color: #fff; border: 1px solid #555; padding: 7px 12px; border-radius: 4px; font-size: 0.82rem; cursor: pointer; width: auto; margin: 0; }
                    .delete-btn:hover { background: #b81d24; border-color: #b81d24; }
                    .no-results { color: #aaa; font-style: italic; display: none; text-align: center; margin-top: 40px; font-size: 1.2rem; }
                </style>
            </head>
            <body>
                <header class="main-header">
                    <a href="/" class="logo">LOCALFLIX</a>
                    <input type="text" id="search" class="search-input" placeholder="🔍 Pesquisar nesta pasta...">
                </header>

                <div class="content">
                    <div class="page-header">
                        <h2 class="page-title">Pasta: ${escapeHtml(categoryName)}</h2>
                        <a href="/" class="back-link">← Voltar para Categorias</a>
                    </div>
                    <div id="no-matches" class="no-results">Nenhum filme corresponde à sua pesquisa.</div>
                    <div class="container">${videoListHTML}</div>
                </div>

                ${renderModalRoot()}

                <script>
                    window.addEventListener('DOMContentLoaded', () => {
                        document.querySelectorAll('.delete-form').forEach((form) => {
                            form.addEventListener('submit', async (event) => {
                                event.preventDefault();

                                const title = form.getAttribute('data-video-title') || 'este filme';
                                const confirmed = await LocalflixModal.confirm({
                                    kicker: 'EXCLUIR',
                                    title: 'Remover filme',
                                    message: 'Tem certeza que deseja excluir "' + title + '"? Essa ação não pode ser desfeita.',
                                    confirmText: 'Excluir',
                                    cancelText: 'Cancelar',
                                    kind: 'error'
                                });

                                if (confirmed) {
                                    form.submit();
                                }
                            });
                        });
                    });

                    const searchInput = document.getElementById('search');
                    const cards = document.querySelectorAll('.video-card');
                    const noMatchesMsg = document.getElementById('no-matches');

                    searchInput.addEventListener('input', (e) => {
                        const searchTerm = e.target.value.toLowerCase().trim();
                        let totalMatches = 0;

                        cards.forEach(card => {
                            const title = card.getAttribute('data-title');
                            if (title.includes(searchTerm)) {
                                card.style.display = 'block';
                                totalMatches++;
                            } else {
                                card.style.display = 'none';
                            }
                        });

                        if (totalMatches === 0 && searchTerm !== '') {
                            noMatchesMsg.style.display = 'block';
                        } else {
                            noMatchesMsg.style.display = 'none';
                        }
                    });
                </script>
            </body>
            </html>
        `);
        return;
    }

    // 2. PÁGINA DE ADMIN: Formulário com layout moderno, clean e tema escuro
    if (pathname === '/admin' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>Painel de Controle - Upload</title>
                ${renderModalHead()}
                <style>
                    body { 
                        background: #141414; 
                        color: white; 
                        font-family: Arial, sans-serif; 
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        min-height: 100vh;
                        margin: 0;
                        padding: 20px;
                        box-sizing: border-box;
                    }
                    
                    .box { 
                        background: #181818; 
                        border: 1px solid #282828; 
                        width: 100%;
                        max-width: 480px; 
                        padding: 40px; 
                        border-radius: 12px; 
                        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
                        text-align: center;
                        opacity: 0;
                        pointer-events: none;
                        transform: translateY(12px);
                        transition: opacity 0.25s ease, transform 0.25s ease;
                    }

                    body.is-unlocked .box {
                        opacity: 1;
                        pointer-events: auto;
                        transform: translateY(0);
                    }
                    
                    h2 { 
                        color: #E50914; 
                        margin-top: 0; 
                        font-size: 1.8rem;
                        font-weight: bold;
                        margin-bottom: 30px;
                    }
                    
                    .form-group {
                        text-align: left;
                        margin-bottom: 22px;
                    }
                    
                    label { 
                        display: block; 
                        margin-bottom: 8px; 
                        color: #aaa; 
                        font-size: 0.9rem; 
                        font-weight: 600;
                        letter-spacing: 0.5px;
                    }
                    
                    /* Customização do Select e inputs de texto */
                    select { 
                        width: 100%; 
                        padding: 14px 16px;
                        background: #2A2A2A; 
                        border: 1px solid #333; 
                        color: white; 
                        border-radius: 6px; 
                        font-size: 1rem;
                        outline: none;
                        transition: all 0.3s ease;
                        box-sizing: border-box;
                        cursor: pointer;
                        appearance: none; /* Remove a seta padrão para estilizar */
                        background-image: url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23aaa' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
                        background-repeat: no-repeat;
                        background-position: right 16px center;
                        background-size: 16px;
                    }
                    
                    select:focus { 
                        border-color: #E50914; 
                        background-color: #333;
                        box-shadow: 0 0 0 3px rgba(229, 9, 20, 0.2);
                    }
                    
                    /* Container estilizado para o Upload de Arquivo */
                    .file-dropzone {
                        position: relative;
                        border: 2px dashed #444;
                        border-radius: 8px;
                        padding: 25px 15px;
                        text-align: center;
                        background: #222;
                        cursor: pointer;
                        transition: all 0.3s ease;
                    }
                    
                    .file-dropzone:hover {
                        border-color: #E50914;
                        background: #262626;
                    }
                    
                    .file-dropzone input[type="file"] { 
                        position: absolute;
                        top: 0;
                        left: 0;
                        width: 100%;
                        height: 100%;
                        opacity: 0;
                        cursor: pointer;
                    }
                    
                    .file-dropzone .upload-icon {
                        font-size: 2rem;
                        margin-bottom: 8px;
                        display: block;
                    }
                    
                    .file-dropzone .file-text {
                        color: #aaa;
                        font-size: 0.9rem;
                    }
                    
                    button { 
                        background: #E50914; 
                        color: white; 
                        border: none; 
                        padding: 15px; 
                        font-size: 1rem; 
                        font-weight: bold; 
                        border-radius: 6px; 
                        cursor: pointer; 
                        width: 100%; 
                        margin-top: 15px; 
                        transition: background 0.2s ease, transform 0.1s ease;
                    }
                    
                    button:hover { 
                        background: #b81d24; 
                    }
                    
                    button:active {
                        transform: scale(0.98);
                    }
                    
                    .back { 
                        display: inline-block; 
                        margin-top: 25px; 
                        color: #888; 
                        text-decoration: none; 
                        font-size: 0.9rem;
                        transition: color 0.2s;
                    }
                    
                    .back:hover {
                        color: #fff;
                    }
                </style>
                <script>
                    window.addEventListener('DOMContentLoaded', async () => {
                        const adminUnlockKey = 'localflix-admin-unlocked';
                        const params = new URLSearchParams(window.location.search);
                        const showUploadNotice = async () => {
                            if (params.get('notice') !== 'upload-success') {
                                return;
                            }

                            const category = params.get('category') || 'Geral';
                            params.delete('notice');
                            params.delete('category');

                            const cleanQuery = params.toString();
                            const cleanUrl = cleanQuery ? window.location.pathname + '?' + cleanQuery : window.location.pathname;
                            window.history.replaceState({}, '', cleanUrl);

                            await LocalflixModal.alert({
                                kicker: 'UPLOAD',
                                title: 'Vídeo salvo',
                                message: 'O vídeo foi salvo com sucesso na categoria "' + category + '".',
                                confirmText: 'Continuar'
                            });
                        };

                        if (sessionStorage.getItem(adminUnlockKey) === '1') {
                            document.body.classList.add('is-unlocked');
                            await showUploadNotice();
                            return;
                        }

                        const senhaCorreta = "qawsedrftg123";
                        const tentativa = await LocalflixModal.prompt({
                            kicker: 'ACESSO RESTRITO',
                            title: 'Digite a senha de administrador',
                            message: 'Informe a senha para liberar o painel de upload.',
                            label: 'Senha de administrador',
                            inputType: 'password',
                            placeholder: '••••••••••••',
                            confirmText: 'Entrar',
                            cancelText: 'Cancelar'
                        });

                        if (tentativa === senhaCorreta) {
                            sessionStorage.setItem(adminUnlockKey, '1');
                            document.body.classList.add('is-unlocked');
                            await showUploadNotice();
                            return;
                        }

                        if (tentativa !== null) {
                            await LocalflixModal.alert({
                                kicker: 'ACESSO NEGADO',
                                title: 'Senha incorreta',
                                message: 'A senha informada não confere. Você será redirecionado para a página inicial.',
                                confirmText: 'Entendi',
                                kind: 'error'
                            });
                        }

                        window.location.href = "/";
                    });

                    // Atualiza o texto da área de upload quando o arquivo for selecionado
                    function updateFileName(input) {
                        const fileText = document.getElementById('file-text');
                        if (input.files && input.files.length > 0) {
                            fileText.innerText = "Arquivo selecionado: " + input.files[0].name;
                            fileText.style.color = "#fff";
                        } else {
                            fileText.innerText = "Clique para selecionar o arquivo .mp4";
                            fileText.style.color = "#aaa";
                        }
                    }
                </script>
            </head>
            <body>
                ${renderModalRoot()}
                <div class="box">
                    <h2>Upload de Novos Vídeos</h2>
                    <form action="/upload" method="POST" enctype="multipart/form-data">
                        
                        <div class="form-group">
                            <label for="category">Categoria</label>
                            <select name="category" id="category" required>
                                <option value="">Selecione uma categoria</option>
                                <option value="Ação">Ação</option>
                                <option value="Comédia">Comédia</option>
                                <option value="Terror">Terror</option>
                                <option value="Drama">Drama</option>
                                <option value="Documentário">Documentário</option>
                                <option value="Animação">Animação</option>
                                <option value="Romance">Romance</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>Arquivo do Vídeo</label>
                            <div class="file-dropzone">
                                <span class="upload-icon">📁</span>
                                <span id="file-text" class="file-text">Clique para selecionar o arquivo .mp4</span>
                                <input type="file" name="video" accept="video/mp4" onchange="updateFileName(this)" required>
                            </div>
                        </div>
                        
                        <button type="submit">Enviar para o Catálogo 🚀</button>
                    </form>
                    <a href="/" class="back">← Voltar ao Catálogo</a>
                </div>
            </body>
            </html>
        `);
        return;
    }

    // 3. PROCESSAMENTO DO UPLOAD (POST): Move o arquivo limpo para a pasta correta
    if (pathname === '/upload' && req.method === 'POST') {
        const form = new formidable.IncomingForm({
            uploadDir: VIDEOS_DIR,
            keepExtensions: true,
            maxFileSize: 2000 * 1024 * 1024 // 2GB
        });

        form.parse(req, (err, fields, files) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                return res.end('Erro no upload.');
            }

            const categoryInput = Array.isArray(fields.category) ? fields.category[0] : fields.category;
            const categoryName = (categoryInput || 'Geral').trim();
            
            const targetCategoryDir = path.join(VIDEOS_DIR, categoryName);
            if (!fs.existsSync(targetCategoryDir)) {
                fs.mkdirSync(targetCategoryDir);
            }

            const fileUploaded = files.video[0];
            const oldPath = fileUploaded.filepath;
            const newPath = path.join(targetCategoryDir, fileUploaded.originalFilename);

            fs.renameSync(oldPath, newPath);

            res.writeHead(302, {
                Location: `/admin?notice=upload-success&category=${encodeURIComponent(categoryName)}`
            });
            res.end();
        });
        return;
    }

    // 4. TELA DO PLAYER
    if (pathname === '/player') {
        const category = urlObj.searchParams.get('category');
        const videoName = urlObj.searchParams.get('name');
        if (!videoName || !category) {
            res.writeHead(400, { 'Content-Type': 'text/plain' });
            return res.end('Parâmetros ausentes.');
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>Assistindo: ${videoName}</title>
                <style>
                    body { background: #141414; color: white; font-family: Arial, sans-serif; margin: 0; padding: 0; }
                    .main-header { background: #000000; display: flex; justify-content: space-between; align-items: center; padding: 15px 40px; box-shadow: 0 4px 10px rgba(0,0,0,0.5); }
                    .logo { color: #E50914; font-size: 1.8rem; font-weight: bold; text-decoration: none; }
                    .content { text-align: center; padding: 30px 20px; }
                    video { width: 85%; max-width: 900px; border: 2px solid #E50914; border-radius: 8px; background: black; margin-top: 15px; }
                    .back-btn { display: inline-block; color: #aaa; text-decoration: none; margin-bottom: 10px; font-size: 1rem; }
                    .back-btn:hover { color: white; }
                </style>
            </head>
            <body>
                <header class="main-header"><a href="/" class="logo">LOCALFLIX</a></header>
                <div class="content">
                    <a href="/category?name=${encodeURIComponent(category)}" class="back-btn">← Voltar para a pasta</a>
                    <h2>${videoName.replace('.mp4', '')} <span style="color: #666; font-size: 1rem;">(${category})</span></h2>
                    <video controls autoplay><source src="/stream?category=${encodeURIComponent(category)}&name=${encodeURIComponent(videoName)}" type="video/mp4"></video>
                </div>
            </body>
            </html>
        `);
        return;
    }

    // 5. ROTA DE STREAMING PARCIAL (CHUNKS)
    if (pathname === '/stream') {
        const category = urlObj.searchParams.get('category') || '';
        const videoName = urlObj.searchParams.get('name') || '';
        const videoPath = path.join(VIDEOS_DIR, category, videoName);

        if (!videoPath.startsWith(VIDEOS_DIR) || !fs.existsSync(videoPath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            return res.end('Vídeo não encontrado.');
        }

        const stat = fs.statSync(videoPath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunkSize = (end - start) + 1;
            
            res.writeHead(206, {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunkSize,
                'Content-Type': 'video/mp4',
            });
            fs.createReadStream(videoPath, { start, end }).pipe(res);
        } else {
            res.writeHead(200, { 'Content-Length': fileSize, 'Content-Type': 'video/mp4' });
            fs.createReadStream(videoPath).pipe(res);
        }
        return;
    }

    // 6. EXCLUSÃO DE VÍDEO
    if (pathname === '/delete' && req.method === 'POST') {
        let body = '';

        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', () => {
            const params = new URLSearchParams(body);
            const category = (params.get('category') || '').trim();
            const videoName = (params.get('name') || '').trim();

            const videoPath = path.join(VIDEOS_DIR, category, videoName);
            const categoryPath = path.join(VIDEOS_DIR, category);

            if (
                !category ||
                !videoName ||
                !videoPath.startsWith(VIDEOS_DIR) ||
                !categoryPath.startsWith(VIDEOS_DIR) ||
                !fs.existsSync(videoPath)
            ) {
                res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                return res.end('Arquivo não encontrado.');
            }

            fs.unlinkSync(videoPath);

            let redirectToHome = false;

            try {
                const remainingFiles = fs.readdirSync(categoryPath);
                if (remainingFiles.length === 0) {
                    fs.rmdirSync(categoryPath);
                    redirectToHome = true;
                }
            } catch (error) {
                // Se a pasta não puder ser removida, seguimos normalmente.
            }

            res.writeHead(302, {
                Location: redirectToHome
                    ? '/'
                    : `/category?name=${encodeURIComponent(category)}`
            });
            res.end();
        });
        return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
}).listen(PORT, () => {
    console.log(`🎬 Servidor completo rodando em http://localhost:${PORT}`);
});
