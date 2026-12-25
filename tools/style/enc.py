import numpy as np,onnxruntime as ort,json
from tokenizers import Tokenizer
def enc(name,texts,bs=64,cls=False,ml=48):
    t=Tokenizer.from_file(f'enc/{name}/tokenizer.json');t.enable_truncation(ml);t.enable_padding(pad_id=1 if name=='mpnet' else 0,pad_token='<pad>' if name=='mpnet' else '[PAD]')
    s=ort.InferenceSession(f'enc/{name}/m.onnx');inp=[i.name for i in s.get_inputs()];o=np.argsort([len(x) for x in texts]);out=[None]*len(texts)
    for a in range(0,len(o),bs):
        ix=o[a:a+bs];e=t.encode_batch([texts[i] for i in ix]);ids=np.array([x.ids for x in e]);m=np.array([x.attention_mask for x in e]);f={'input_ids':ids,'attention_mask':m}
        if 'token_type_ids' in inp:f['token_type_ids']=ids*0
        h=s.run(None,f)[0];v=h[:,0] if cls else (h*m[...,None]).sum(1)/m.sum(1)[:,None]
        for i,x in zip(ix,v):out[i]=x/np.linalg.norm(x)
    return np.array(out,np.float32)
