# 手もとで動かすための小さなサーバー。POST /save?名前 で tools/bake/ に保存する
import http.server,os,sys,urllib.parse
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(R);os.makedirs('tools/bake',exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(s):
        n=os.path.basename(urllib.parse.urlparse(s.path).query);d=s.rfile.read(int(s.headers['Content-Length']));open('tools/bake/'+n,'wb').write(d);s.send_response(200);s.send_header('Content-Length','0');s.end_headers()
    def end_headers(s):s.send_header('Cache-Control','no-store');super().end_headers()
    def log_message(s,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8771),H).serve_forever()
