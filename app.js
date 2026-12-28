const config = window.CULTOPLAY_CONFIG;
const release = document.getElementById("release");
const button = document.getElementById("download");
const label = document.getElementById("download-label");
const folderUrl = "https://drive.google.com/drive/folders/" + config.folderId;
document.getElementById("year").textContent = new Date().getFullYear();

function fileId(link) {
  if (!link) return "";
  if (/^[A-Za-z0-9_-]+$/.test(link)) return link;
  try {
    const url = new URL(link);
    if (url.hostname !== "drive.google.com") return "";
    return url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/)?.[1] || url.searchParams.get("id") || "";
  } catch { return ""; }
}

function setDownload(id, version) {
  button.href = "https://drive.google.com/uc?export=download&id=" + encodeURIComponent(id);
  label.textContent = "Baixar instalador";
  release.textContent = version ? "Versão disponível: " + version : "Disponível para Windows";
}

async function loadFromFolder() {
  const query = new URLSearchParams({
    q: "'" + config.folderId + "' in parents and trashed = false",
    fields: "nextPageToken,files(id,name)",
    page_size: "1000",
    key: config.driveApiKey
  });
  const files = [];
  do {
    const response = await fetch("https://www.googleapis.com/drive/v3/files?" + query);
    if (!response.ok) throw new Error("Não foi possível consultar o Drive.");
    const page = await response.json();
    files.push(...(page.files || []));
    if (page.nextPageToken) query.set("pageToken", page.nextPageToken);
    else break;
  } while (true);
  const installers = files.filter(f => f.name.toLowerCase() === "cultoplay-setup.exe");
  if (installers.length !== 1) throw new Error("Instalador não encontrado ou duplicado.");
  let version = "";
  const versionFile = files.find(f => f.name.toLowerCase() === "versao.txt");
  if (versionFile) {
    try {
      const response = await fetch("https://www.googleapis.com/drive/v3/files/" +
        encodeURIComponent(versionFile.id) + "?alt=media&key=" + encodeURIComponent(config.driveApiKey));
      if (response.ok) version = (await response.text()).trim().slice(0, 80);
    } catch {}
  }
  setDownload(installers[0].id, version);
}

async function init() {
  const id = fileId(config.installerLink);
  if (id) setDownload(id, config.version);
  if (config.driveApiKey) {
    try { await loadFromFolder(); return; } catch { /* mantém o link configurado, se houver */ }
  }
  if (!id) {
    button.href = folderUrl;
    label.textContent = "Abrir pasta do Drive";
    release.textContent = "Instalador disponível na pasta do Drive";
  }
}
init();
