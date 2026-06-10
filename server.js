const http = require('http');
const fs = require('fs');
const path = require('path');
const formidable = require('formidable');

const PORT = 3000;
const VIDEOS_DIR = path.join(__dirname, 'videos');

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
                        <div class="video-card" data-title="${category.toLowerCase()}">
                            <div class="folder-icon">📁</div>
                            <h3>${category}</h3>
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
                    <a href="/" class="logo">NETFLIX LOCAL</a>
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

                <script>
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
                    <div class="movie-item" data-title="${videoTitle.toLowerCase()}">
                        <a href="/player?category=${encodeURIComponent(categoryName)}&name=${encodeURIComponent(file)}" class="video-card-link">
                            <div class="video-card">
                                <div style="font-size: 3.5rem; margin-bottom: 10px;">🎬</div>
                                <h3>${videoTitle}</h3>
                            </div>
                        </a>
                        <form class="delete-form" action="/delete" method="POST" onsubmit="return confirm('Excluir este filme?');">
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
                <title>Categoria: ${categoryName}</title>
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
                    <a href="/" class="logo">NETFLIX LOCAL</a>
                    <input type="text" id="search" class="search-input" placeholder="🔍 Pesquisar nesta pasta...">
                </header>

                <div class="content">
                    <div class="page-header">
                        <h2 class="page-title">Pasta: ${categoryName}</h2>
                        <a href="/" class="back-link">← Voltar para Categorias</a>
                    </div>
                    <div id="no-matches" class="no-results">Nenhum filme corresponde à sua pesquisa.</div>
                    <div class="container">${videoListHTML}</div>
                </div>

                <script>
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
                <style>
                    body { 
                        display: none; 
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
                    window.addEventListener('DOMContentLoaded', () => {
                        const senhaCorreta = "qawsedrftg123";
                        const tentativa = prompt("Digite a senha de administrador:");
                        if (tentativa === senhaCorreta) { 
                            document.body.style.display = "flex"; 
                        } else { 
                            alert("Senha incorreta!"); 
                            window.location.href = "/"; 
                        }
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

            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`<script>alert('Salvo na categoria "${categoryName}"!'); window.location.href = '/';</script>`);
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
                <header class="main-header"><a href="/" class="logo">NETFLIX LOCAL</a></header>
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

            try {
                const remainingFiles = fs.readdirSync(categoryPath);
                if (remainingFiles.length === 0) {
                    fs.rmdirSync(categoryPath);
                }
            } catch (error) {
                // Se a pasta não puder ser removida, seguimos normalmente.
            }

            res.writeHead(302, { Location: `/category?name=${encodeURIComponent(category)}` });
            res.end();
        });
        return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
}).listen(PORT, () => {
    console.log(`🎬 Servidor completo rodando em http://localhost:${PORT}`);
});
