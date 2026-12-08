use std::fs;
use std::path::{Component, Path, PathBuf};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

/// Pasta de dados do app (%APPDATA%\com.victornery.flowstate.mt).
fn data_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

/// Caminho de um arquivo dentro da pasta de dados; recusa "..", caminhos absolutos etc.
fn data_path(app: &tauri::AppHandle, name: &str) -> Result<PathBuf, String> {
    let rel = Path::new(name);
    if name.is_empty() || !rel.components().all(|c| matches!(c, Component::Normal(_))) {
        return Err(format!("nome de arquivo inválido: {name}"));
    }
    Ok(data_dir(app)?.join(rel))
}

/// Grava num arquivo temporário e renomeia: se o app cair no meio, o arquivo antigo continua íntegro.
fn write_atomic(path: &Path, contents: &str) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let tmp = path.with_extension("tmp");
    fs::write(&tmp, contents).map_err(|e| e.to_string())?;
    fs::rename(&tmp, path).map_err(|e| e.to_string())
}

#[tauri::command]
fn fs_read(app: tauri::AppHandle, name: String) -> Result<Option<String>, String> {
    let path = data_path(&app, &name)?;
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(path).map(Some).map_err(|e| e.to_string())
}

#[tauri::command]
fn fs_write(app: tauri::AppHandle, name: String, data: String) -> Result<(), String> {
    let path = data_path(&app, &name)?;
    // guarda a versão anterior da biblioteca, por segurança
    if name == "library.json" && path.exists() {
        let _ = fs::copy(&path, path.with_extension("json.bak"));
    }
    write_atomic(&path, &data)
}

#[tauri::command]
fn fs_delete(app: tauri::AppHandle, name: String) -> Result<(), String> {
    let path = data_path(&app, &name)?;
    if path.exists() {
        fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Procura o progresso salvo pelas versões anteriores do Flow State (Tauri 2 ou Electron).
#[tauri::command]
fn load_legacy() -> Option<String> {
    let appdata = std::env::var("APPDATA").ok()?;
    let candidates = [
        PathBuf::from(&appdata).join("com.victornery.flowstate").join("progresso.json"),
        PathBuf::from(&appdata).join("FlowState").join("progresso_flow.json"),
        PathBuf::from(&appdata).join("app").join("progresso_flow.json"),
    ];
    for path in candidates {
        if let Ok(text) = fs::read_to_string(&path) {
            if text.contains("\"paragraphs\"") {
                return Some(text);
            }
        }
    }
    None
}

/// Pergunta onde salvar e grava o arquivo. Devolve o caminho, ou None se cancelou.
#[tauri::command]
async fn export_file(
    app: tauri::AppHandle,
    file_name: String,
    contents: String,
) -> Result<Option<String>, String> {
    let picked = app
        .dialog()
        .file()
        .set_file_name(&file_name)
        .add_filter("Flow State", &["json"])
        .blocking_save_file();
    let Some(picked) = picked else {
        return Ok(None);
    };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    write_atomic(&path, &contents)?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            fs_read,
            fs_write,
            fs_delete,
            load_legacy,
            export_file
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Flow State");
}
