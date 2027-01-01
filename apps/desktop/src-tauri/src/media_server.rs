use std::collections::HashMap;
use std::fs::File;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::{Arc, RwLock};
use std::thread;

#[derive(Clone)]
pub struct MediaServer {
    port: u16,
    files: Arc<RwLock<HashMap<String, PathBuf>>>,
}

impl MediaServer {
    pub fn start() -> Result<Self, String> {
        let listener =
            TcpListener::bind("127.0.0.1:0").map_err(|e| format!("Media server bind error: {e}"))?;
        let port = listener
            .local_addr()
            .map_err(|e| format!("Media server addr error: {e}"))?
            .port();
        let files: Arc<RwLock<HashMap<String, PathBuf>>> = Arc::new(RwLock::new(HashMap::new()));
        let map_ref = Arc::clone(&files);

        thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                let map_clone = Arc::clone(&map_ref);
                thread::spawn(move || {
                    let _ = handle_connection(stream, &map_clone);
                });
            }
        });

        Ok(Self { port, files })
    }

    pub fn register_file(&self, path: &Path) -> Result<String, String> {
        let canon = std::fs::canonicalize(path)
            .map_err(|e| format!("Cannot read media file {}: {e}", path.display()))?;
        if !canon.is_file() {
            return Err("Selected path is not a file".into());
        }
        let id = make_id(&canon);
        let ext = canon
            .extension()
            .and_then(|s| s.to_str())
            .unwrap_or("bin")
            .to_ascii_lowercase();
        let key = format!("{id}.{ext}");
        if let Ok(mut guard) = self.files.write() {
            guard.insert(key.clone(), canon);
        }
        Ok(format!("http://127.0.0.1:{}/media/{key}", self.port))
    }
}

fn make_id(path: &Path) -> String {
    let mut h: u64 = 0xcbf29ce484222325;
    for &b in path.to_string_lossy().as_bytes() {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    format!("{h:016x}")
}

fn content_type(key: &str) -> &'static str {
    if key.ends_with(".mp4") || key.ends_with(".m4v") {
        "video/mp4"
    } else if key.ends_with(".webm") {
        "video/webm"
    } else if key.ends_with(".mov") {
        "video/quicktime"
    } else if key.ends_with(".png") {
        "image/png"
    } else if key.ends_with(".jpg") || key.ends_with(".jpeg") {
        "image/jpeg"
    } else {
        "application/octet-stream"
    }
}

pub fn parse_byte_range(header: &str, total: u64) -> Option<(u64, u64)> {
    if total == 0 {
        return None;
    }
    let val = header.trim().strip_prefix("bytes=")?;
    let (start_s, end_s) = val.split_once('-')?;
    if start_s.is_empty() {
        let suffix: u64 = end_s.trim().parse().ok()?;
        let take = suffix.min(total);
        return Some((total - take, total - 1));
    }
    let start: u64 = start_s.trim().parse().ok()?;
    if start >= total {
        return None;
    }
    let end = if end_s.trim().is_empty() {
        total - 1
    } else {
        end_s.trim().parse::<u64>().ok()?.min(total - 1)
    };
    if end < start {
        return None;
    }
    Some((start, end))
}

fn handle_connection(
    mut stream: TcpStream,
    files: &Arc<RwLock<HashMap<String, PathBuf>>>,
) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream.try_clone()?);
    let mut req_line = String::new();
    if reader.read_line(&mut req_line)? == 0 {
        return Ok(());
    }
    let mut parts = req_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let raw_target = parts.next().unwrap_or("/");
    let target = raw_target.split('?').next().unwrap_or(raw_target);

    let mut range_header: Option<String> = None;
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line)? == 0 || line == "\r\n" || line == "\n" {
            break;
        }
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("Range") {
                range_header = Some(v.trim().to_string());
            }
        }
    }

    if method == "OPTIONS" {
        let hdr = "HTTP/1.1 204 No Content\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, HEAD, OPTIONS\r\nConnection: close\r\n\r\n";
        return stream.write_all(hdr.as_bytes());
    }
    if method != "GET" && method != "HEAD" {
        return stream.write_all(b"HTTP/1.1 405 Method Not Allowed\r\nConnection: close\r\n\r\n");
    }

    let Some(key) = target.strip_prefix("/media/") else {
        return stream.write_all(b"HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
    };
    let path_opt = files.read().ok().and_then(|g| g.get(key).cloned());
    let Some(file_path) = path_opt else {
        return stream.write_all(b"HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
    };

    let mut file = File::open(&file_path)?;
    let total = file.metadata()?.len();
    let mime = content_type(key);

    if let Some(ref rh) = range_header {
        if let Some((start, end)) = parse_byte_range(rh, total) {
            let len = end - start + 1;
            let hdr = format!(
                "HTTP/1.1 206 Partial Content\r\nContent-Type: {mime}\r\nAccept-Ranges: bytes\r\nContent-Range: bytes {start}-{end}/{total}\r\nContent-Length: {len}\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n"
            );
            stream.write_all(hdr.as_bytes())?;
            if method == "GET" {
                file.seek(SeekFrom::Start(start))?;
                let mut limited = file.take(len);
                std::io::copy(&mut limited, &mut stream)?;
            }
            return Ok(());
        }
        return stream.write_all(
            format!("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */{total}\r\nConnection: close\r\n\r\n")
                .as_bytes(),
        );
    }

    let hdr = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: {mime}\r\nAccept-Ranges: bytes\r\nContent-Length: {total}\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n"
    );
    stream.write_all(hdr.as_bytes())?;
    if method == "GET" {
        std::io::copy(&mut file, &mut stream)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_http_ranges_cleanly() {
        assert_eq!(parse_byte_range("bytes=0-99", 500), Some((0, 99)));
        assert_eq!(parse_byte_range("bytes=100-", 500), Some((100, 499)));
        assert_eq!(parse_byte_range("bytes=-50", 500), Some((450, 499)));
        assert_eq!(parse_byte_range("bytes=600-700", 500), None);
    }

    #[test]
    fn serves_registered_file_over_range() {
        let srv = MediaServer::start().expect("server should start");
        let tmp = std::env::temp_dir().join("luminous_media_test.mp4");
        std::fs::write(&tmp, b"0123456789ABCDEF").unwrap();
        let url = srv.register_file(&tmp).unwrap();
        let addr = url.strip_prefix("http://").unwrap().split('/').next().unwrap();
        let path = &url[url.find("/media/").unwrap()..];

        let mut sock = TcpStream::connect(addr).unwrap();
        sock.write_all(format!("GET {path} HTTP/1.1\r\nHost: {addr}\r\nRange: bytes=4-9\r\n\r\n").as_bytes())
            .unwrap();
        let mut resp = String::new();
        sock.read_to_string(&mut resp).unwrap();
        assert!(resp.contains("206 Partial Content"));
        assert!(resp.ends_with("456789"));
        let _ = std::fs::remove_file(&tmp);
    }
}
