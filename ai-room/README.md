# AI 라운지 — 멀티 AI 채팅방

한 번의 질문을 여러 AI에게 동시에 던지고, 답변을 한 화면에서 나란히 비교하는 정적 웹앱입니다.
서버가 없고, API 키와 대화 기록은 사용하는 브라우저의 `localStorage`에만 저장됩니다.

- 주소: https://chang881210-lang.github.io/ai-room/
- 구성: `index.html` · `styles.css` · `app.js` (빌드 도구 없음)

## 기본 멤버

| 멤버 | 방식 | 비고 |
| --- | --- | --- |
| ChatGPT | API 직접 호출 (OpenAI) | `api.openai.com/v1/chat/completions` |
| Claude | API 직접 호출 (Anthropic) | `anthropic-dangerous-direct-browser-access` 헤더 사용 |
| Vooy | 웹 브리지(복붙) | https://vooy.com/ko |
| Muse | 웹 브리지(복붙) | https://muse.ai |
| Pickle | 웹 브리지(복붙) | https://pickle.com/ko |
| Cue: | 웹 브리지(복붙) | https://cue.naver.com |
| Gemini | API 직접 호출 | 기본 꺼짐, 키 등록 후 켜기 |

`＋ 멤버 추가`로 이름·유형(웹 브리지 / OpenAI / Anthropic / Gemini / OpenRouter / OpenAI 호환)·
모델·색상·아이콘·바로가기 URL·역할 메모를 지정해 무제한으로 슬롯을 늘릴 수 있습니다.
추가한 멤버도 `localStorage`에 저장되어 새로고침 후에도 유지됩니다.

## API 키

1. 오른쪽 위 **API 키** 버튼을 엽니다.
2. OpenAI / Anthropic / Gemini / OpenRouter 키를 입력합니다. (입력 즉시 브라우저에만 저장)
3. 키는 각 제공사 도메인으로만 전송되며, 이 앱에는 백엔드가 없습니다.
4. 공용 PC에서는 **모두 삭제**로 지웁니다.

## 웹 브리지형(Vooy·Muse·Pickle·Cue) 사용법

1. 질문을 보내면 브리지 카드가 함께 열립니다.
2. **프롬프트 복사** → **서비스 열기** → 해당 서비스에 붙여넣고 답변을 받습니다.
3. 받은 답변을 카드의 입력창에 붙여넣고 **답변 저장**을 누릅니다.
4. 저장한 답변은 API 답변과 똑같이 비교·복사·비평 요청·취합 프롬프트에 포함됩니다.

## 기타 기능

- 공통 시스템 프롬프트 + 프리셋(블로그·마케팅, 팩트체크, 요약, 아이디어, 코드 리뷰)
- 답변 카드별 `복사` · `비평 요청`(다른 AI에게 인용 전달), 턴별 `취합 프롬프트 복사`
- 여러 대화방 관리, 이전 대화 맥락 포함 토글
- Markdown / JSON 내보내기, JSON 가져오기, 전체 대화 복사
- 다크/라이트 테마, 모바일은 카드 탭 전환
