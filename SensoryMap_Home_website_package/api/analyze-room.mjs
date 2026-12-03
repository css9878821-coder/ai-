export async function handleAnalyze(payload) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return { status: 503, body: { error: '서버에 OPENAI_API_KEY가 설정되지 않았습니다. 배포 환경 변수에 API 키를 등록해 주세요.' } };
  if (!payload || !Array.isArray(payload.images) || payload.images.length < 1 || payload.images.length > 3) {
    return { status: 400, body: { error: '공간 사진은 1~3장 첨부해야 합니다.' } };
  }
  const totalBytes = payload.images.reduce((n, x) => n + (typeof x === 'string' ? x.length : 0), 0);
  if (totalBytes > 5_000_000) return { status: 413, body: { error: '사진 용량이 너무 큽니다. 사진 수를 줄이거나 더 작은 이미지로 다시 시도해 주세요.' } };
  const allowed = /^data:image\/(jpeg|png|webp);base64,/;
  if (payload.images.some(x => typeof x !== 'string' || !allowed.test(x))) return { status: 400, body: { error: 'JPEG, PNG, WEBP 이미지 파일만 지원합니다.' } };

  const summary = {
    childAge: `${payload.age}세`, room: payload.room, activity: payload.activity,
    sp2Form: payload.sp2Form, testVersion: payload.testVersion, testDate: payload.testDate || '미입력',
    officialSP2CategoriesEnteredByCaregiver: payload.profiles || {},
    environmentChecklist: payload.environment || [],
    parentEnvironmentDescription: payload.environmentNote || '',
    floorAndMat: payload.floorType || '미입력', lightingAndDaylight: payload.lightInfo || '미입력',
    furnitureAndPathways: payload.furnitureInfo || '미입력',
    childComfortPreferencesReportedByCaregiver: payload.comfortInfo || '미입력',
    concreteDifficultySituation: payload.problemInfo || '',
    caregiverPriority: payload.priority || '', additionalReportNotes: payload.profileNote || ''
  };
  const prompt = `당신은 소아 작업치료와 주거환경 접근성에 관한 정보를 정리하는 보조 AI입니다. 의료적 진단·치료를 하지 않습니다. 아래 입력 정보와 첨부된 가정 공간 사진을 함께 검토해, 부모가 실제로 시도해 볼 수 있는 구체적이고 안전한 환경 조정 아이디어를 한국어로 작성하세요.

[아동 및 보호자 입력 정보]\n${JSON.stringify(summary, null, 2)}

[반드시 지킬 분석 원칙]
1. 사진에서 실제로 보이는 것과 보호자가 입력한 정보를 분리하세요. 관찰할 수 없는 가구의 크기·거리·조도·소음·재질 촉감은 단정하지 마세요.
2. 사진에서 보이는 가구 배치, 통로, 창문, 조명기구, 빛의 유입 방향, 반사·눈부심 가능성, 바닥재, 매트/러그 유무와 가장자리, 눈에 보이는 장애물을 구체적으로 기술하세요. 사진에 없거나 가려진 부분은 '확인 불가'라고 쓰세요.
3. SP-2 결과는 보호자가 입력한 공식 결과 범주 그대로 참고하세요. SP-2 점수 재계산, 규준 재판정, 아동의 감각 특성 진단, 점수만으로 선호·행동 원인 단정은 절대 하지 마세요. 입력된 검사 양식에 없는 하위영역은 해석하지 마세요.
4. 제안은 반드시 사진 속 위치나 물체를 지칭해 구체화하세요. 예: '사진 오른쪽 벽면의 수납장 앞 통로에 놓인 바구니를 수납장 안으로 옮겨 통로를 비워 보세요.' 단, 사진에 실제로 보일 때만 쓰세요. 위치를 특정할 수 없으면 '사진에서 위치 확인이 어려움'이라고 명시하세요.
5. 조명은 '사진상 밝아 보임/어두워 보임', 창문과 조명기구 위치, 눈부심 가능성까지만 말하세요. lux 수치나 실제 밝기를 측정했다고 주장하지 마세요. 커튼·블라인드·간접조명·조명 방향 조정 등 되돌릴 수 있는 대안을 제시하고, 조명을 지나치게 어둡게 만들지 않도록 하세요.
6. 매트는 사진에서 확인되는지/확인되지 않는지 구분하세요. 매트가 없다는 이유만으로 감각 매트를 권하지 마세요. 필요한 경우 미끄럼 방지, 가장자리 들뜸·걸림, 청소·위생, 공간 목적을 함께 고려하세요. 욕실·현관 등 물기가 있는 곳은 미끄럼 방지와 고정 상태를 우선하세요. 두꺼운/불안정한 매트로 걸림 위험을 만들지 마세요.
7. 가구 이동은 통로 폭·문 여닫힘·콘센트·창문·난방기·비상 대피·넘어짐 위험을 고려하세요. 고정형 가구를 임의로 옮기거나 높은 가구를 불안정하게 배치하라고 하지 마세요.
8. 아동이 편안해하는 조건은 보호자가 입력한 내용이 있을 때만 반영하세요. 아이에게 불편하거나 강제적인 감각 노출을 권하지 말고 선택권을 제공하세요.
9. 제안은 우선순위 3~5개로, 각 항목마다 '사진/입력에서 확인된 근거', '구체적으로 바꿀 위치와 방법', '기대할 수 있는 참여상의 목적(효과 보장 금지)', '안전 확인', '변화 관찰 지표'를 작성하세요. 적용할 근거가 부족하면 억지로 채우지 말고 추가 사진이나 정보가 필요하다고 하세요.
10. 마지막에 '사진만으로 확인할 수 없는 항목'과 '전문가 확인이 필요한 경우'를 별도로 작성하세요. 사진 속 아동이 있거나 개인정보가 보이면 식별·추론하지 마세요.

[출력 형식]
## 1. 사진에서 확인한 공간 특징
## 2. 입력 정보와 SP-2 결과의 참고 연결
## 3. 우선순위별 구체적인 환경 개선안
각 제안은 '현재 상태 / 바꿔볼 위치·방법 / 제안 이유 / 안전 확인 / 변화 관찰' 소제목을 사용하세요.
## 4. 사진만으로 확인할 수 없는 사항
## 5. 다음 단계
전문가 상담이 필요한 상황과 보호자가 추가로 확인하면 좋은 사진 각도·정보를 안내하세요.

확실하지 않은 것은 반드시 불확실하다고 표시하고, 일반론만 반복하지 말고 사진 속 구체적 요소와 입력 내용을 연결하세요.`;
  const content = [{ type: 'input_text', text: prompt }, ...payload.images.map(image_url => ({ type: 'input_image', image_url, detail: 'high' }))];
  let response;
  try {
    response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_VISION_MODEL || 'gpt-4.1', input: [{ role: 'user', content }], max_output_tokens: 2200 })
    });
  } catch (e) { return { status: 502, body: { error: 'AI 분석 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.' } }; }
  const raw = await response.json().catch(() => ({}));
  if (!response.ok) return { status: 502, body: { error: raw?.error?.message || 'AI 분석 요청이 실패했습니다. 서버 설정을 확인해 주세요.' } };
  const analysis = (raw.output || []).flatMap(item => item.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('\n').trim();
  if (!analysis) return { status: 502, body: { error: 'AI가 분석 결과를 반환하지 않았습니다. 다시 시도해 주세요.' } };
  return { status: 200, body: { analysis } };
}
