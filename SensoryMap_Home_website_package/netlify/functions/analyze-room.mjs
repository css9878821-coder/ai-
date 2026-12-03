import { handleAnalyze } from '../../api/analyze-room.mjs';
export default async (request) => {
  if (request.method !== 'POST') return new Response(JSON.stringify({error:'POST 요청만 허용됩니다.'}), {status:405, headers:{'Content-Type':'application/json'}});
  try { const payload = await request.json(); const result = await handleAnalyze(payload); return new Response(JSON.stringify(result.body), {status:result.status, headers:{'Content-Type':'application/json'}}); }
  catch { return new Response(JSON.stringify({error:'요청을 처리하지 못했습니다. 입력과 사진 용량을 확인해 주세요.'}), {status:400, headers:{'Content-Type':'application/json'}}); }
};
