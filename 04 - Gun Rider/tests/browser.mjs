import http from 'node:http';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const root = fileURLToPath(new URL('../', import.meta.url));
const profile = await mkdtemp(path.join(tmpdir(),'rider-smoke-'));
const server = http.createServer(async (req,res)=>{
    try {
        const url = new URL(req.url,'http://localhost');
        const file = path.resolve(root,decodeURIComponent(url.pathname.slice(1)) || 'gunrider.html');
        if (!file.startsWith(root) && file !== path.resolve(root, '../img/gun-rider.png')) throw Error();
        let data = await readFile(file);
        if (file.endsWith('.html')) {
            data = data.toString().replace(/<script src="(?:https:|\.\.\/firebase).*?<\/script>/g,'')
                .replace(/<link href="https:.*?>/g,'')
                .replace('</body>','<script src="tests/solo.js"></script></body>');
        }
        const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
        res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream');
        res.end(data);
    } catch {res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
try {
    const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
        ['--headless=new','--disable-background-networking','--no-first-run','--user-data-dir='+profile,
         '--virtual-time-budget=4000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'],
        {windowsHide:true,timeout:45000,stdio:['ignore','pipe','inherit']});
    let html='';
    chrome.stdout.on('data',chunk=>html+=chunk);
    await new Promise((resolve,reject)=>chrome.on('error',reject).on('close',resolve));
    const result=html.match(/<pre id="result">([\s\S]*?)<\/pre>/)?.[1];
    console.log(result || 'Browser did not return a result');
    if (!result?.startsWith('PASS')) process.exitCode=1;
} finally {
    server.close();
    await rm(profile,{recursive:true,force:true,maxRetries:4});
}
