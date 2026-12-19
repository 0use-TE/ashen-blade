import json, subprocess,concurrent.futures,sys,hashlib,os
from pathlib import Path
def get(url,output):
    subprocess.run(['curl.exe','--ssl-no-revoke','--max-time','26','-fsSL',url,'-o',str(output)],check=True)
def asset(name):
    name,keys=name.split(':')
    path=Path(name+'.json')
    if not path.exists():get('https://api.polyhaven.com/files/'+name,path)
    data=json.loads(path.read_text(encoding='utf-8'))
    print(name,list(data),flush=True)
    for k in keys.split(','):
        key,scale=k.split('.')
        pic=data[key][scale+'k']['jpg']
        file=Path(pic['url'].split('/')[-1])
        if not file.exists():get(pic['url'],file)
        assert hashlib.md5(file.read_bytes()).hexdigest()==pic['md5']
        print(file,flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    jobs=[pool.submit(asset,item) for item in sys.argv[1:]]
    for a in jobs:
        if a.exception():print(a.exception())
