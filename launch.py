"""Portable entry point; all paths are relative to this file."""
import argparse
import os
import socket
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

import uvicorn

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    url = f'http://127.0.0.1:{args.port}'
    with socket.socket() as probe:
        busy = probe.connect_ex(('127.0.0.1', args.port)) == 0
    if busy:
        try:
            import json
            with urllib.request.urlopen(url + '/api/health', timeout=2) as response:
                info = json.load(response)
            if info.get('status') == 'ok' and info.get('device') == 'CPU' and 'tasks' in info:
                print(f'Website is already running: {url}')
                if not args.no_browser:
                    webbrowser.open(url)
                return
        except Exception:
            pass
        raise SystemExit(f'Port {args.port} is occupied. Run with --port 8001 or close the other program.')
    if not args.no_browser:
        def open_when_ready():
            for _ in range(80):
                try:
                    with urllib.request.urlopen(url + '/api/health', timeout=1):
                        webbrowser.open(url)
                        return
                except Exception:
                    time.sleep(.25)
        threading.Thread(target=open_when_ready, daemon=True).start()
    print(f'\nSHENGSHI AI - {url}\nKeep this window open. Press Ctrl+C to stop.\n')
    uvicorn.run('app.main:app', host='127.0.0.1', port=args.port, log_level='info', ws_max_size=8192, ws_max_queue=4)

if __name__ == '__main__':
    main()
