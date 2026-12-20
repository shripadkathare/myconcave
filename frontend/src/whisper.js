import {pipeline,env} from '@huggingface/transformers'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
let recognizer
self.onmessage=async({data})=>{
 try{
 recognizer??=await pipeline('automatic-speech-recognition','onnx-community/whisper-tiny.en',{device:'wasm',dtype:'q8'})
 const {text}=await recognizer(data,{chunk_length_s:25,stride_length_s:4})
 self.postMessage({text})
 }catch{self.postMessage({error:true})}
}
