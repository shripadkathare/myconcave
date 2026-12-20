import {fileURLToPath} from 'node:url'
export default {
 server:{host:'127.0.0.1',port:5173,strictPort:true,proxy:{'/api':{target:'http://127.0.0.1:4197',changeOrigin:true}}},
 esbuild:{jsx:'automatic'},
 resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},
 build:{target:['chrome90','safari15.4','firefox100','edge90']},
 worker:{format:'es'}
}


