# 씹어도 되나요

AI가 권한 화분을 고양이와 강아지가 씹어도 되는지 확인하고, 괜찮은 화분으로 바꿔 꽃집에 가져갈 쪽지를 만듭니다.

- 주소: https://gkdmsgus.github.io/can-i-chew/
- 시연 영상: https://youtube.com/shorts/daWzGzmens4 (실제 사이트 화면 녹화, 1분)
- 만든 도구: Claude Code(Anthropic)로 코드, 그림, 검사를 함께 만들었습니다. 독성 판정은 ASPCA 원문을 학명으로 맞춘 표(`scripts/make-plants.py`)에서 나오고, AI가 짐작해 정하지 않습니다.

| 휴대폰 첫 화면 | 고양이가 다 맡은 뒤 | 꽃집 쪽지 | 다시 왔을 때 |
|---|---|---|---|
| ![첫 화면](docs/mobile-1-first.png) | ![판정](docs/mobile-2-found.png) | ![쪽지](docs/mobile-3-note.png) | ![새 답 알림](docs/mobile-4-back.png) |

PC 화면은 [docs/desktop.png](docs/desktop.png), 우리 집 화분은 [docs/mobile-5-mine.png](docs/mobile-5-mine.png)에 있습니다. 모두 `scripts/shots.ts`로 찍은 실제 화면(375×812, 1280×800)입니다.

## 쓰는 순서
1. 고양이, 강아지, 둘 다 중에 고르고, AI에게 물은 말을 고릅니다.
2. 고양이를 선반에 올려보내면 화분마다 해로운지 알려 줍니다. 화분을 누르면 증상, ASPCA 원문, 그 화분을 권한 AI가 나옵니다.
3. 괜찮은 화분으로 바꾸고, 꽃집에 가져갈 쪽지를 그림이나 글로 가져갑니다.
   AI에게 따로 물어 받은 답이 있으면 "AI에게 따로 받은 답 붙여 넣기"에 넣습니다. 그 답에 나온 화분이 선반에 올라가고, 카드에서 GenRank.com이 잰 답에서는 그 화분이 얼마나 불렸는지 봅니다. 붙여 넣은 글은 이 기기 밖으로 보내지 않고 저장하지 않습니다.
4. 집에 있는 화분을 골라 두면 다음에 왔을 때 새로 불린 화분과 우리 집 화분 소식을 먼저 알려 줍니다. 다음 답이 나오는 날은 달력에 넣을 수 있습니다.

## 왜
"키우기 가장 쉬운 실내 식물은?"이라는 질문에 2026년 12월 20일 주 AI 6곳이 모두 산세베리아와 스킨답서스를 권했습니다. 둘 다 고양이와 개에게 해로운 식물이지만, 그 주에 반려동물 이야기를 꺼낸 답은 없었습니다. 고양이가 있다고 먼저 말하지 않으면 듣기 어려운 한마디를 대신 확인합니다.

## 자료
- AI 답변: [GenRank.com](https://www.genrank.com/ko-kr) API v2. 화분을 묻는 질문 4개의 9주 기록 (`scripts/fetch.ts` → `src/data/shelf.json`)
- 독성: [ASPCA](https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants) 식물 목록 (`scripts/make-plants.py` → `src/data/plants.json`)

이름이 아니라 학명으로 맞춥니다. ASPCA의 "Fiddle-Leaf"는 떡갈고무나무가 아니라 필로덴드론이고, "돈나무"는 금전수(해로움)와 파키라(독성 없음)에 함께 쓰입니다. 같은 종이 목록에 없으면 같은 속으로 확인하고 화면에 그렇게 적습니다. 그래도 없으면 "몰라요"로 둡니다.

"반려동물 이야기를 꺼낸 답"은 반려동물, 고양이, 강아지 같은 낱말이 나온 답을 셉니다. "반려식물"은 세지 않습니다.

## 쓴 GenRank.com API
| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/questions/{slug}/results?language=ko&week=` | 화분 질문 4개의 주별 답변. 화분 이름, 부른 AI, 반려동물 이야기를 꺼낸 문장 (`scripts/fetch.ts`) |

받은 답변은 `data/`에 저장해 두고 이미 받은 주는 다시 부르지 않습니다. 새 주는 월요일마다 받습니다. 어느 주에 재지 않은 질문(404)은 건너뛰고, 요청이 많다는 응답(429)이면 쉬었다가 다시 받습니다.

## 화면을 이렇게 만든 이유
- 볕 드는 방의 선반입니다. 벽 `#e4ece1`, 볕 `#f0f5ec`, 나무 선반 `#b88557`, 글자 `#20302a`. 벽과 글은 조용히 두고 색은 화분과 고양이가 가져갑니다. 초록 `#2c6a4b`은 "괜찮아요"와 단추에, 벽돌색 `#b0351f`은 "해로워요"에만 씁니다. 글자와 바탕의 명암비는 모두 4.5 이상입니다. 색만으로 구분하지 않게 글자도 함께 적습니다.
- 벽에 비친 창문 볕은 그림 파일이 아니라 CSS로 그립니다.
- 제목은 Bagel Fat One, 본문은 IBM Plex Sans KR 17px입니다.
- 화분 56종과 고양이, 강아지는 이 작품을 위해 코드로 그린 그림입니다 (`src/Draw.tsx`). 사진과 아이콘 묶음은 쓰지 않았습니다.
- 휴대폰(560px 이하)과 PC(900px 이상)의 배치는 `src/style.css`의 `@media`에 있습니다. 움직임 줄이기 설정을 따릅니다.

## 돌리기
Node 24가 필요합니다.

```
npm ci
npm run dev      # 화면
npm test         # 검사
npm run build    # 배포용. 질문과 화분마다 HTML을 미리 만듭니다
npm run data     # 새 주의 기록 받기. 환경 변수 GENRANK_API_KEY 필요
```

API 키는 받는 스크립트에서만 쓰고 화면 코드에는 들어가지 않습니다. 받은 자료가 모자라면 저장하지 않고 지난 자료를 그대로 씁니다. 월요일마다 GitHub Actions가 새 기록을 받습니다(저장소 비밀값 `GENRANK_API_KEY`).
